import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, sep } from 'node:path';

const normalize = (value) =>
  value
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\\/g, '/')
    .trim();
const identity = (project, fullName) => JSON.stringify([project, normalize(fullName)]);

/** Cruza casos e intentos antes de comparar estados y adjuntos. */
export function auditResults(nativeReport, allureResults, resultsDirectory) {
  const nativeCases = new Map();
  function visit(suite, ancestors = []) {
    const titles = [...ancestors, suite.title];
    for (const specification of suite.specs ?? []) {
      const fullName = [...titles, specification.title].join(' › ');
      for (const test of specification.tests) {
        const key = identity(test.projectName, fullName);
        if (nativeCases.has(key)) throw new Error('Identidad nativa duplicada: ' + key);
        nativeCases.set(key, test.results);
      }
    }
    for (const child of suite.suites ?? []) visit(child, titles);
  }
  for (const suite of nativeReport.suites) visit(suite);
  const allureCases = new Map();
  const uuids = new Set();
  for (const result of allureResults) {
    if (!result.uuid || uuids.has(result.uuid)) throw new Error('UUID Allure ausente o duplicado');
    uuids.add(result.uuid);
    const project = result.parameters?.find((parameter) => parameter.name === 'Project')?.value;
    const key = identity(project, result.fullName);
    if (!nativeCases.has(key)) throw new Error('Caso Allure desconocido: ' + key);
    const attempts = allureCases.get(key) ?? [];
    attempts.push(result);
    allureCases.set(key, attempts);
  }
  let attachmentCount = 0;
  const statusCounts = {};
  const root = realpathSync(resultsDirectory);
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  function verifyAttachments(node) {
    const attachments = [];
    for (const attachment of node.attachments ?? []) {
      const path = resolve(root, attachment.source);
      if (!existsSync(path) || !realpathSync(path).startsWith(root + sep)) {
        throw new Error('Adjunto ausente o fuera de la corrida: ' + attachment.source);
      }
      attachmentCount++;
      attachments.push({ ...attachment, digest: digest(readFileSync(path)) });
    }
    for (const step of node.steps ?? []) attachments.push(...verifyAttachments(step));
    return attachments;
  }
  for (const [key, expectedAttempts] of nativeCases) {
    const actualAttempts = (allureCases.get(key) ?? []).sort(
      (first, second) => first.start - second.start,
    );
    if (actualAttempts.length !== expectedAttempts.length)
      throw new Error('Intentos distintos: ' + key);
    for (const [index, expected] of [...expectedAttempts]
      .sort((first, second) => first.retry - second.retry)
      .entries()) {
      const actual = actualAttempts[index];
      const allowed = {
        passed: ['passed'],
        skipped: ['skipped'],
        failed: ['failed', 'broken'],
        timedOut: ['failed', 'broken'],
        interrupted: ['broken', 'unknown'],
      }[expected.status];
      if (!allowed?.includes(actual.status)) throw new Error('Estado distinto: ' + key);
      if (expected.errors?.length) {
        const details = normalize(
          (actual.statusDetails?.message ?? '') + '\n' + (actual.statusDetails?.trace ?? ''),
        );
        for (const error of expected.errors) {
          const lines = normalize(error.message ?? error.value ?? '')
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
          if (lines.some((line) => !details.includes(line)))
            throw new Error('Error original ausente o truncado: ' + key);
        }
      }
      const actualAttachments = verifyAttachments(actual);
      for (const attachment of expected.attachments ?? []) {
        let bytes;
        if (attachment.path) {
          const artifactMarker = normalize(attachment.path).lastIndexOf('/artifacts/');
          const portablePath =
            artifactMarker < 0
              ? attachment.path
              : resolve(root, '..', normalize(attachment.path).slice(artifactMarker + 1));
          bytes = readFileSync(portablePath);
        } else if (attachment.body) {
          bytes =
            typeof attachment.body === 'string'
              ? Buffer.from(attachment.body, 'base64')
              : Buffer.from(attachment.body.data);
        } else throw new Error('Adjunto nativo sin contenido: ' + attachment.name);
        if (attachment.contentType === 'application/vnd.allure.message+json') {
          // Allure consume estos mensajes como metadatos; no los publica como adjuntos.
          const message = JSON.parse(bytes.toString('utf8'));
          if (message.type !== 'metadata' || !message.data || typeof message.data !== 'object')
            throw new Error('Mensaje interno Allure no reconocido');
          for (const [field, value] of Object.entries(message.data)) {
            if (field === 'labels' && Array.isArray(value)) {
              if (
                value.some(
                  (label) =>
                    !actual.labels?.some(
                      (candidate) =>
                        candidate.name === label.name && candidate.value === label.value,
                    ),
                )
              )
                throw new Error('Metadatos Allure perdidos: labels');
            } else if (field === 'displayName') {
              if (actual.name !== value) throw new Error('Metadatos Allure perdidos: displayName');
            } else if (field === 'descriptionHtml') {
              if (actual.descriptionHtml !== value)
                throw new Error('Metadatos Allure perdidos: descriptionHtml');
            } else throw new Error('Campo de metadata Allure no verificado: ' + field);
          }
          continue;
        }
        const match = actualAttachments.findIndex(
          (candidate) => candidate.name === attachment.name && candidate.digest === digest(bytes),
        );
        if (match < 0)
          throw new Error('Adjunto nativo perdido o alterado en Allure: ' + attachment.name);
        actualAttachments.splice(match, 1);
      }
      statusCounts[actual.status] = (statusCounts[actual.status] ?? 0) + 1;
    }
  }
  if (nativeReport.errors?.length)
    throw new Error('Errores globales del runner requieren revisión');
  return {
    scenarios: nativeCases.size,
    attempts: allureResults.length,
    statusCounts,
    attachmentCount,
    nativeStats: nativeReport.stats,
  };
}
