import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { auditResults } from './lib/audit-results.mjs';

if (process.argv.length !== 3) throw new Error('Uso: node scripts/audit-allure.mjs <corrida>');
const runDirectory = resolve(process.argv[2]);
const resultsDirectory = join(runDirectory, 'allure-results');
const nativeReport = JSON.parse(readFileSync(join(runDirectory, 'results.json'), 'utf8'));
const results = readdirSync(resultsDirectory)
  .filter((filename) => filename.endsWith('-result.json'))
  .map((filename) => JSON.parse(readFileSync(join(resultsDirectory, filename), 'utf8')));
const audit = auditResults(nativeReport, results, resultsDirectory);
writeFileSync(join(runDirectory, 'allure-audit.json'), JSON.stringify(audit, null, 2));
console.log(JSON.stringify(audit, null, 2));
