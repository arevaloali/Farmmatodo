import { defineConfig } from '@playwright/test';
import configuration from './playwright.config.js';

// Deliberately failing, offline controls; never included in the product suite.
export default defineConfig({
  ...configuration,
  timeout: 1500,
  expect: { timeout: 300 },
  projects: [{ name: 'control', testDir: './tests/control' }],
});
