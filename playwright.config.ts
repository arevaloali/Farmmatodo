import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const reportDirectory = process.env.QA_RUN_DIR ?? 'reports/latest';
const generatedTestDirectory = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['tests/steps/**/*.ts', 'tests/support/fixtures.ts'],
});
export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  timeout: 45000,
  expect: { timeout: 10000 },
  retries: 0,
  workers: 1,
  outputDir: `${reportDirectory}/artifacts`,
  reporter: [
    ['./tests/support/reporting/terminal-reporter.ts'],
    [
      'allure-playwright',
      {
        resultsDir: `${reportDirectory}/allure-results`,
        detail: false,
        suiteTitle: false,
        environmentInfo: { node: process.version, platform: process.platform },
      },
    ],
    ['html', { outputFolder: `${reportDirectory}/html`, open: 'never' }],
    ['json', { outputFile: `${reportDirectory}/results.json` }],
  ],
  use: {
    baseURL: 'https://wordcounter.net',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    { name: 'integration', testDir: './tests/integration' },
    { name: 'chromium', testDir: generatedTestDirectory, use: { browserName: 'chromium' } },
  ],
});
