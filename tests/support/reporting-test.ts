import { test as base } from '@playwright/test';
import { caseReportFixture, type ReportingFixtures } from './reporting/case-report.js';

export const test = base.extend<ReportingFixtures>({ caseReport: caseReportFixture });
export { expect } from '@playwright/test';
