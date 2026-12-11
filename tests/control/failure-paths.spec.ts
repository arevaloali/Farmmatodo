import { test, expect } from '../support/reporting-test.js';

test.beforeEach(async ({ page, caseReport }) => {
  const viewport = page.viewportSize();
  Object.assign(caseReport.context, {
    URL: 'about:blank (contenido offline)',
    Navegador: 'Chromium ' + (page.context().browser()?.version() ?? 'versión no disponible'),
    Viewport: viewport ? viewport.width + ' × ' + viewport.height : 'No disponible',
  });
});

test('CONTROL-01 — Diferencia de caracteres (fallo deliberado)', async ({ page, caseReport }) => {
  await page.setContent('<h1>57</h1>');
  caseReport.input = { tipo: 'Control offline deliberado', texto: '57' };
  await caseReport.verify(
    'Comprobar caracteres',
    { caracteres: '58' },
    () => expect(page.getByRole('heading')).toHaveText('58'),
    async () => ({ caracteres: await page.getByRole('heading').innerText() }),
  );
});

test('CONTROL-02 — Timeout (fallo deliberado)', async ({ page }) => {
  await page.setContent('<h1>offline timeout control</h1>');
  await page.getByRole('button', { name: 'CONTROL_MISSING_BUTTON' }).click();
});

test.skip('CONTROL-03 — Caso omitido deliberadamente', async () => {});
