import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditResults } from '../../scripts/lib/audit-results.mjs';

function fixture(status = 'passed') {
  return {
    native: {
      suites: [
        {
          title: 'case.spec.ts',
          specs: [
            {
              title: 'counts text',
              tests: [
                {
                  projectName: 'unit',
                  results: [
                    {
                      status,
                      retry: 0,
                      errors: status === 'failed' ? [{ message: 'original failure' }] : [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      errors: [],
      stats: {},
    },
    allure: [
      {
        uuid: 'unique',
        fullName: 'case.spec.ts › counts text',
        name: 'counts text',
        parameters: [{ name: 'Project', value: 'unit' }],
        status,
        start: 1,
        statusDetails: status === 'failed' ? { message: 'original failure' } : {},
      },
    ],
  };
}
function withDirectory(callback) {
  const directory = mkdtempSync(join(tmpdir(), 'farmatodo-audit-'));
  try {
    callback(directory);
  } finally {
    rmSync(directory, { recursive: true });
  }
}
test('acepta identidades y estados coincidentes', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    assert.equal(auditResults(native, allure, directory).attempts, 1);
  }));
test('rechaza otro caso aunque coincidan los totales', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    allure[0].fullName = 'case.spec.ts › other';
    assert.throws(() => auditResults(native, allure, directory), /desconocido/);
  }));
test('rechaza proyecto incorrecto', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    allure[0].parameters[0].value = 'chromium';
    assert.throws(() => auditResults(native, allure, directory), /desconocido/);
  }));
test('rechaza omitido cambiado a aprobado', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('skipped');
    allure[0].status = 'passed';
    assert.throws(() => auditResults(native, allure, directory), /Estado/);
  }));
test('rechaza error original perdido', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('failed');
    allure[0].statusDetails = {};
    assert.throws(() => auditResults(native, allure, directory), /original ausente/);
  }));
test('rechaza UUID duplicado', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    allure.push(structuredClone(allure[0]));
    assert.throws(() => auditResults(native, allure, directory), /duplicado/);
  }));
test('rechaza un intento ausente', () =>
  withDirectory((directory) => {
    const { native } = fixture();
    assert.throws(() => auditResults(native, [], directory), /Intentos/);
  }));
test('valida adjuntos anidados existentes y detecta ausentes', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    allure[0].steps = [{ attachments: [{ source: 'screen.png' }] }];
    assert.throws(() => auditResults(native, allure, directory), /Adjunto/);
    writeFileSync(join(directory, 'screen.png'), 'synthetic');
    assert.equal(auditResults(native, allure, directory).attachmentCount, 1);
  }));
test('verifica el orden y la cantidad de los reintentos', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('failed');
    native.suites[0].specs[0].tests[0].results.push({ status: 'passed', retry: 1, errors: [] });
    allure.push({
      ...structuredClone(allure[0]),
      uuid: 'retry',
      start: 2,
      status: 'passed',
      statusDetails: {},
    });
    assert.equal(auditResults(native, allure.reverse(), directory).attempts, 2);
  }));

test('rechaza diagnóstico truncado a su primera línea', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('failed');
    native.suites[0].specs[0].tests[0].results[0].errors[0].message =
      'original failure\nExpected: wanted\nReceived: actual';
    assert.throws(() => auditResults(native, allure, directory), /truncado/);
  }));

test('rechaza la pérdida total de adjuntos declarados por el runner', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('failed');
    const path = join(directory, 'native.png');
    writeFileSync(path, 'native screenshot');
    native.suites[0].specs[0].tests[0].results[0].attachments = [{ name: 'screenshot', path }];
    assert.throws(() => auditResults(native, allure, directory), /Adjunto nativo perdido/);
  }));

test('compara los bytes del adjunto, no solo su nombre y existencia', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture('failed');
    const path = join(directory, 'native.png');
    writeFileSync(path, 'native screenshot');
    writeFileSync(join(directory, 'allure.png'), 'different screenshot');
    native.suites[0].specs[0].tests[0].results[0].attachments = [{ name: 'screenshot', path }];
    allure[0].attachments = [{ name: 'screenshot', source: 'allure.png' }];
    assert.throws(() => auditResults(native, allure, directory), /alterado/);
    writeFileSync(join(directory, 'allure.png'), 'native screenshot');
    assert.equal(auditResults(native, allure, directory).attachmentCount, 1);
  }));

test('valida que los mensajes internos se materialicen como metadatos', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    allure[0].labels = [{ name: 'parentSuite', value: 'WordCounter' }];
    const metadata = { type: 'metadata', data: { labels: allure[0].labels } };
    native.suites[0].specs[0].tests[0].results[0].attachments = [
      {
        name: 'Allure Metadata (metadata)',
        contentType: 'application/vnd.allure.message+json',
        body: Buffer.from(JSON.stringify(metadata)).toString('base64'),
      },
    ];
    assert.equal(auditResults(native, allure, directory).attempts, 1);
    allure[0].labels = [];
    assert.throws(() => auditResults(native, allure, directory), /Metadatos/);
  }));

test('rechaza descripción perdida aunque el mensaje interno se conserve', () =>
  withDirectory((directory) => {
    const { native, allure } = fixture();
    native.suites[0].specs[0].tests[0].results[0].attachments = [
      {
        name: 'Allure Metadata (metadata)',
        contentType: 'application/vnd.allure.message+json',
        body: Buffer.from(
          JSON.stringify({
            type: 'metadata',
            data: { descriptionHtml: '<p>Entrada y obtenido</p>' },
          }),
        ).toString('base64'),
      },
    ];
    assert.throws(() => auditResults(native, allure, directory), /descriptionHtml/);
    allure[0].descriptionHtml = '<p>Entrada y obtenido</p>';
    assert.equal(auditResults(native, allure, directory).attempts, 1);
  }));
