import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

mkdirSync('reports', { recursive: true });
const runDirectory = mkdtempSync(resolve('reports/failure-control-'));
const execution = spawnSync(
  process.execPath,
  ['--import', 'tsx', 'scripts/harness.ts', 'control'],
  {
    stdio: 'inherit',
    env: { ...process.env, QA_RUN_DIR: runDirectory },
  },
);
assert.equal(execution.status, 1, 'El arnés debe fallar con código 1');
const audit = JSON.parse(readFileSync(resolve(runDirectory, 'allure-audit.json'), 'utf8'));
assert.equal(audit.scenarios, 3);
assert.equal(audit.statusCounts.skipped, 1);
assert.equal((audit.statusCounts.failed ?? 0) + (audit.statusCounts.broken ?? 0), 2);
const files = readdirSync(resolve(runDirectory, 'artifacts'), { recursive: true });
assert.equal(files.filter((filename) => String(filename).endsWith('.png')).length, 2);
assert.equal(files.filter((filename) => String(filename).endsWith('trace.zip')).length, 2);
assert.ok(readFileSync(resolve(runDirectory, 'results.json'), 'utf8').includes('Expected:'));
const terminalLog = readFileSync(resolve(runDirectory, 'terminal.log'), 'utf8');
assert.match(terminalLog, /CONTROL-01.*Comprobar caracteres/);
assert.match(terminalLog, /Entrada recibida:/);
assert.match(terminalLog, /Resultado esperado:.*58/);
assert.match(terminalLog, /Resultado obtenido:.*57/);
assert.match(terminalLog, /CONTROL-02.*Tiempo agotado/);
assert.match(terminalLog, /CONTROL_MISSING_BUTTON/);
assert.match(terminalLog, /CONTROL-03.*Omitido/);
assert.doesNotMatch(terminalLog, /\u001b/);
const allureDirectory = resolve(runDirectory, 'allure-results');
const assertionResult = readdirSync(allureDirectory)
  .filter((name) => name.endsWith('-result.json'))
  .map((name) => JSON.parse(readFileSync(resolve(allureDirectory, name), 'utf8')))
  .find((result) => result.name.startsWith('CONTROL-01'));
assert.match(assertionResult.descriptionHtml, /data-difference="true"/);
assert.match(assertionResult.descriptionHtml, /Caracteres: esperado/);
assert.match(assertionResult.descriptionHtml, /58/);
assert.match(assertionResult.descriptionHtml, /57/);
console.log(
  'Controles de fallo verificados: aserción, timeout, omitido, errores y evidencias. ' +
    runDirectory,
);
