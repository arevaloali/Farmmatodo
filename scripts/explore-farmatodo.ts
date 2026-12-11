import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const evidenceDirectory = resolve(
  'docs/evidence/explorations',
  new Date().toISOString().replace(/[:.]/g, '-'),
);
mkdirSync(evidenceDirectory, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
const page = await context.newPage();
const observations: Record<string, unknown> = {
  started: new Date().toISOString(),
  viewport: '1440x900',
};
try {
  await page.goto('https://www.farmatodo.com.co/', { waitUntil: 'domcontentloaded' });
  const search = page.getByRole('textbox', { name: 'Buscador', exact: true });
  await expect(search).toBeVisible();
  let reachedCartByTab = false;
  for (let position = 0; position < 50; position++) {
    await page.keyboard.press('Tab');
    if (
      await page
        .locator('#nav-bar-cart-redirect')
        .evaluate((element) => element === document.activeElement)
    ) {
      reachedCartByTab = true;
      break;
    }
  }
  observations.reachedCartByTab = reachedCartByTab;
  if (reachedCartByTab) {
    await page.keyboard.press('Enter');
    const keyboardNavigated = await expect(page)
      .toHaveURL(/\/carrito/, { timeout: 5000 })
      .then(
        () => true,
        () => false,
      );
    observations.cartEnterNavigated = keyboardNavigated;
    await page.screenshot({ path: resolve(evidenceDirectory, 'cart-keyboard.png') });
    if (keyboardNavigated)
      await page.goto('https://www.farmatodo.com.co/', { waitUntil: 'domcontentloaded' });
  }
  await search.fill('zzqa987654sinproducto');
  await search.press('Enter');
  const emptySearchNavigated = await expect(page)
    .toHaveURL(/product=zzqa987654sinproducto/, { timeout: 15000 })
    .then(
      () => true,
      () => false,
    );
  observations.emptySearchEnterNavigated = emptySearchNavigated;
  if (!emptySearchNavigated)
    await page.goto(
      'https://www.farmatodo.com.co/buscar?product=zzqa987654sinproducto&departamento=Todos&filtros=',
      { waitUntil: 'domcontentloaded' },
    );
  await expect(page.getByText('No se han encontrado más resultados', { exact: true })).toBeVisible({
    timeout: 20000,
  });
  observations.emptySearch = { url: page.url(), message: 'No se han encontrado más resultados' };
  await page.screenshot({ path: resolve(evidenceDirectory, 'empty-search.png') });
  await search.fill('lactovit');
  await search.press('Enter');
  const productSearchNavigated = await expect(page)
    .toHaveURL(/product=lactovit/, { timeout: 15000 })
    .then(
      () => true,
      () => false,
    );
  observations.productSearchEnterNavigated = productSearchNavigated;
  if (!productSearchNavigated)
    await page.goto(
      'https://www.farmatodo.com.co/buscar?product=lactovit&departamento=Todos&filtros=',
      { waitUntil: 'domcontentloaded' },
    );
  await expect(page.getByRole('heading', { name: 'lactovit', exact: true })).toBeVisible({
    timeout: 20000,
  });
  observations.searchResultsUrl = page.url();
  await page.screenshot({ path: resolve(evidenceDirectory, 'search-results.png') });
  await page.locator('[data-test="product-name-1050639"]').click();
  await expect(page).toHaveURL(/\/producto\/1050639-/);
  await expect(
    page.getByRole('heading', { name: /Gel Baño Reparador Lactovit Lactourea/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Agregar producto', exact: true })).toBeVisible();
  observations.productUrl = page.url();
  await page.screenshot({ path: resolve(evidenceDirectory, 'product-detail.png') });
} catch (error) {
  observations.error = error instanceof Error ? error.message : String(error);
  process.exitCode = 1;
} finally {
  try {
    writeFileSync(
      resolve(evidenceDirectory, 'observations.json'),
      JSON.stringify(observations, null, 2),
    );
    await context.tracing.stop({ path: resolve(evidenceDirectory, 'exploration-trace.zip') });
  } finally {
    try {
      await context.close();
    } finally {
      await browser.close();
    }
  }
}
