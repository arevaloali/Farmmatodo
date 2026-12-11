import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, relative, resolve, sep } from 'node:path';

const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

export function verifyEvidencePackage(outputDirectory, manifest) {
  const evidenceRoot = realpathSync(resolve(outputDirectory, 'evidence')) + sep;
  for (const item of manifest) {
    const path = resolve(outputDirectory, item.path);
    if (!existsSync(path) || !realpathSync(path).startsWith(evidenceRoot))
      throw new Error('Evidencia fuera del paquete: ' + item.path);
    if (statSync(path).size !== item.bytes || hash(path) !== item.sha256)
      throw new Error('Evidencia alterada: ' + item.path);
  }
  return manifest.length;
}

export function packageExploratoryEvidence(projectRoot, outputDirectory, documents) {
  const sourceRoot = realpathSync(resolve(projectRoot, 'docs/evidence'));
  const sources = new Set();
  for (const document of documents) {
    const text = readFileSync(resolve(projectRoot, document), 'utf8');
    for (const match of text.matchAll(/\]\((evidence\/[^)]+)\)/g)) {
      const source = resolve(projectRoot, 'docs', match[1]);
      if (
        !existsSync(source) ||
        !realpathSync(source).startsWith(sourceRoot + sep) ||
        !statSync(source).isFile()
      )
        throw new Error('Evidencia ausente o fuera del origen: ' + match[1]);
      sources.add(realpathSync(source));
      if (relative(sourceRoot, source).startsWith('explorations' + sep)) {
        for (const name of readdirSync(dirname(source))) {
          const sibling = resolve(dirname(source), name);
          if (statSync(sibling).isFile() && realpathSync(sibling).startsWith(sourceRoot + sep))
            sources.add(realpathSync(sibling));
        }
      }
    }
  }
  mkdirSync(resolve(outputDirectory, 'evidence'), { recursive: true });
  const manifest = [...sources].sort().map((source) => {
    const local = 'evidence/' + relative(sourceRoot, source).split(sep).join('/');
    const destination = resolve(outputDirectory, local);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(source, destination);
    return {
      source: 'docs/' + local,
      path: local,
      bytes: statSync(source).size,
      sha256: hash(source),
    };
  });
  verifyEvidencePackage(outputDirectory, manifest);
  writeFileSync(
    resolve(outputDirectory, 'evidence-manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
  return manifest;
}
