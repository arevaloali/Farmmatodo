import { WordCounterPage } from '../../infrastructure/ui/word-counter-page.js';

export class AnalyzeTextTask {
  constructor(private readonly wordCounterPage: WordCounterPage) {}

  async startWithDefaultSettings(): Promise<void> {
    await this.wordCounterPage.open();
  }

  async analyze(text: string): Promise<void> {
    await this.wordCounterPage.enterText(text);
  }

  async clear(): Promise<void> {
    await this.wordCounterPage.selectAllContent();
    await this.wordCounterPage.deleteSelection();
  }

  async replaceText(text: string): Promise<void> {
    await this.wordCounterPage.selectAllContent();
    await this.wordCounterPage.typeOverSelection(text);
  }
}
