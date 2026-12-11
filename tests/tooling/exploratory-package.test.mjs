import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  packageExploratoryEvidence,
  verifyEvidencePackage,
} from '../../scripts/lib/exploratory-evidence.mjs';

function fixture(callback) {
  const root = mkdtempSync(join(tmpdir(), 'farmatodo-evidence-'));
  mkdirSync(join(root, 'docs/evidence'), { recursive: true });
  mkdirSync(join(root, 'output'));
  try {
    callback(root);
  } finally {
    rmSync(root, { recursive: true });
  }
}

test('incluye el archivo enlazado, preserva bytes y detecta alteraciones', () =>
  fixture((root) => {
    writeFileSync(join(root, 'docs/evidence/capture.png'), 'synthetic screenshot');
    writeFileSync(join(root, 'docs/report.md'), '[Captura](evidence/capture.png)');
    const manifest = packageExploratoryEvidence(root, join(root, 'output'), ['docs/report.md']);
    assert.equal(manifest.length, 1);
    assert.equal(
      readFileSync(join(root, 'output/evidence/capture.png'), 'utf8'),
      'synthetic screenshot',
    );
    assert.equal(verifyEvidencePackage(join(root, 'output'), manifest), 1);
    writeFileSync(join(root, 'output/evidence/capture.png'), 'tampered');
    assert.throws(() => verifyEvidencePackage(join(root, 'output'), manifest), /alterada/);
  }));

test('no entrega enlaces rotos ni permite salir de evidence', () =>
  fixture((root) => {
    writeFileSync(join(root, 'docs/report.md'), '[Captura](evidence/missing.png)');
    assert.throws(
      () => packageExploratoryEvidence(root, join(root, 'output'), ['docs/report.md']),
      /ausente/,
    );
    writeFileSync(join(root, 'docs/private.txt'), 'not evidence');
    writeFileSync(join(root, 'docs/report.md'), '[Fuera](evidence/../private.txt)');
    assert.throws(
      () => packageExploratoryEvidence(root, join(root, 'output'), ['docs/report.md']),
      /fuera/,
    );
  }));
