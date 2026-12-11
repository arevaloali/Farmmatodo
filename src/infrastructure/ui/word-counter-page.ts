import { expect, type Page } from '@playwright/test';

export interface KeywordExpectation {
  word: string;
  occurrences: number;
}

export class WordCounterPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(this.page.locator('#box')).toBeVisible();
  }

  async enterText(text: string): Promise<void> {
    await this.page.locator('#box').fill(text);
  }

  async selectAllContent(): Promise<void> {
    await this.page.locator('#box').press('ControlOrMeta+A');
  }

  async typeOverSelection(text: string): Promise<void> {
    await this.page.keyboard.insertText(text);
  }

  async deleteSelection(): Promise<void> {
    await this.page.locator('#box').press('Backspace');
  }

  async expectCounts(expectedWords: number, expectedCharacters: number): Promise<void> {
    await expect(this.page.locator('#word_count')).toBeVisible();
    await expect(this.page.locator('#character_count')).toBeVisible();
    await expect(this.page.locator('#word_count')).toHaveText(String(expectedWords));
    await expect(this.page.locator('#character_count')).toHaveText(String(expectedCharacters));
  }

  async readCounts(): Promise<{ palabras: string; caracteres: string }> {
    return {
      palabras: await this.page.locator('#word_count').innerText(),
      caracteres: await this.page.locator('#character_count').innerText(),
    };
  }

  async readTopKeywords(): Promise<KeywordExpectation[]> {
    return this.page
      .locator('#kwd-accordion-data .list-group-item')
      .filter({ has: this.page.locator('.word') })
      .evaluateAll((rows) =>
        rows.slice(0, 3).map((row) => ({
          word: row.querySelector('.word')?.textContent?.trim() ?? '',
          occurrences: Number.parseInt(row.querySelector('.badge')?.textContent?.trim() ?? '', 10),
        })),
      );
  }

  async expectTopKeywords(expectedKeywords: KeywordExpectation[]): Promise<void> {
    const keywordRows = this.page
      .locator('#kwd-accordion-data .list-group-item')
      .filter({ has: this.page.locator('.word') });
    if (expectedKeywords.length === 0) {
      await expect(keywordRows).toHaveCount(0);
      return;
    }
    for (const [position, keyword] of expectedKeywords.entries()) {
      const keywordRow = keywordRows.nth(position);
      await expect(keywordRow).toBeVisible();
      await expect(keywordRow.locator('.word')).toHaveText(keyword.word);
      await expect(keywordRow.locator('.badge')).toHaveText(
        new RegExp(`^\\s*${keyword.occurrences}\\s+\\(\\d+%\\)$`),
      );
    }
    if (expectedKeywords.length < 3) {
      await expect(keywordRows).toHaveCount(expectedKeywords.length);
    }
  }
}
