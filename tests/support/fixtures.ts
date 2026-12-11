import { test as base } from 'playwright-bdd';
import { WordCounterPage } from '../../src/infrastructure/ui/word-counter-page.js';
import { AnalyzeTextTask } from '../../src/application/tasks/analyze-text-task.js';
import { caseReportFixture, type ReportingFixtures } from './reporting/case-report.js';

interface WordCounterFixtures {
  wordCounterPage: WordCounterPage;
  analyzeTextTask: AnalyzeTextTask;
}

export const test = base.extend<WordCounterFixtures & ReportingFixtures>({
  caseReport: caseReportFixture,
  wordCounterPage: async ({ page, caseReport }, use) => {
    Object.assign(caseReport.context, {
      URL: 'https://wordcounter.net/',
      Navegador: 'Chromium ' + (page.context().browser()?.version() ?? 'versión no disponible'),
      Viewport: page.viewportSize()
        ? page.viewportSize()!.width + ' × ' + page.viewportSize()!.height
        : 'No disponible',
    });
    try {
      await use(new WordCounterPage(page));
    } finally {
      caseReport.context.URL = page.url();
    }
  },
  analyzeTextTask: async ({ wordCounterPage }, use) => {
    await use(new AnalyzeTextTask(wordCounterPage));
  },
});
