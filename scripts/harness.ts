import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { JSONReport, JSONReportSuite, JSONReportTest } from 'playwright/types/testReporter';

interface ScenarioSummary {
  title: string;
  project: string;
  status: JSONReportTest['status'];
  attempts: JSONReportTest['results'];
}

const executionScope = process.argv[2] ?? 'all';
if (!['all', 'unit', 'integration', 'web', 'control'].includes(executionScope)) {
  throw new Error('Uso: npm run harness -- [all|unit|integration|web|control]');
}
const runDirectory = resolve(
  process.env.QA_RUN_DIR ?? resolve('reports', new Date().toISOString().replace(/[:.]/g, '-')),
);
mkdirSync(runDirectory, { recursive: true });
const executionEnvironment: NodeJS.ProcessEnv = { ...process.env, QA_RUN_DIR: runDirectory };
const runnerArguments = [
  '--no-install',
  'playwright',
  'test',
  ...(executionScope === 'control'
    ? ['--config=playwright.control.config.ts']
    : executionScope === 'all'
      ? []
      : [`--project=${executionScope === 'web' ? 'chromium' : executionScope}`]),
];
const revisionResult = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });
executionEnvironment.QA_REVISION =
  revisionResult.status === 0
    ? revisionResult.stdout.trim()
    : 'No disponible: proyecto sin repositorio Git';
writeFileSync(
  `${runDirectory}/environment.json`,
  JSON.stringify(
    {
      started: new Date().toISOString(),
      command: ['npx', ...runnerArguments],
      node: process.version,
      platform: process.platform,
      revision: revisionResult.status === 0 ? revisionResult.stdout.trim() : null,
      scope: executionScope,
    },
    null,
    2,
  ),
);
if (executionScope === 'all' || executionScope === 'web') {
  const generationResult = spawnSync('npx', ['--no-install', 'bddgen'], {
    stdio: 'inherit',
    env: executionEnvironment,
  });
  if (generationResult.status !== 0) process.exit(generationResult.status ?? 1);
}
const executionResult = spawnSync('npx', runnerArguments, {
  stdio: 'inherit',
  env: executionEnvironment,
});
let auditFailed = false;
try {
  const report: JSONReport = JSON.parse(readFileSync(`${runDirectory}/results.json`, 'utf8'));
  const scenarios: ScenarioSummary[] = [];
  function collectScenarios(suite: JSONReportSuite): void {
    for (const specification of suite.specs) {
      for (const scenario of specification.tests) {
        scenarios.push({
          title: specification.title,
          project: scenario.projectName,
          status: scenario.status,
          attempts: scenario.results,
        });
      }
    }
    for (const childSuite of suite.suites ?? []) collectScenarios(childSuite);
  }
  for (const suite of report.suites) collectScenarios(suite);
  writeFileSync(
    `${runDirectory}/summary.json`,
    JSON.stringify(
      {
        stats: report.stats,
        errors: report.errors,
        scenarios,
      },
      null,
      2,
    ),
  );
  console.log(`Reporte: ${runDirectory}/html/index.html`);
  const projectNames: Record<string, string> = {
    chromium: 'Web',
    unit: 'Dominio',
    integration: 'CLI',
    control: 'Controles',
  };
  const groupCounts = new Map<string, number>();
  for (const scenario of scenarios)
    groupCounts.set(scenario.project, (groupCounts.get(scenario.project) ?? 0) + 1);
  const scope = [...groupCounts]
    .map(([project, count]) => count + ' ' + (projectNames[project] ?? project))
    .join(' · ');
  const allureGeneration = spawnSync(
    'npx',
    [
      '--no-install',
      'allure',
      'awesome',
      `${runDirectory}/allure-results`,
      '--output',
      `${runDirectory}/allure-report`,
      '--single-file',
      '--theme',
      'light',
      '--name',
      'QA Farmatodo — ' + scenarios.length + ' casos (' + scope + ')',
    ],
    { stdio: 'inherit' },
  );
  if (allureGeneration.status !== 0) throw new Error('Falló la generación de Allure');
  const guideGeneration = spawnSync(
    process.execPath,
    ['scripts/build-report-guide.mjs', runDirectory],
    { stdio: 'inherit' },
  );
  if (guideGeneration.status !== 0) throw new Error('Falló la guía de entregables del reporte');
  const allureAudit = spawnSync(process.execPath, ['scripts/audit-allure.mjs', runDirectory], {
    stdio: 'inherit',
  });
  if (allureAudit.status !== 0) throw new Error('Falló la auditoría de Allure');
  console.log(`Allure: ${runDirectory}/allure-report/index.html`);
} catch (error) {
  auditFailed = true;
  console.error('No se pudo auditar el reporte:', error);
}
process.exitCode = auditFailed ? 1 : (executionResult.status ?? 1);
