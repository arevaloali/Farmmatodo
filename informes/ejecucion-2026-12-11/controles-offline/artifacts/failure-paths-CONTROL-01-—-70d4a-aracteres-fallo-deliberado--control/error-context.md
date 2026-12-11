# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/control/failure-paths.spec.ts >> CONTROL-01 — Diferencia de caracteres (fallo deliberado)
- Location: tests/control/failure-paths.spec.ts:12:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByRole('heading')
Expected: "58"
Received: "57"
Timeout:  300ms

Call log:
  - Expect "toHaveText" with timeout 300ms
  - waiting for getByRole('heading')
    7 × locator resolved to <h1>57</h1>
      - unexpected value "57"

```

```yaml
- heading "57" [level=1]
```

# Test source

```ts
  1  | import { test, expect } from '../support/reporting-test.js';
  2  | 
  3  | test.beforeEach(async ({ page, caseReport }) => {
  4  |   const viewport = page.viewportSize();
  5  |   Object.assign(caseReport.context, {
  6  |     URL: 'about:blank (contenido offline)',
  7  |     Navegador: 'Chromium ' + (page.context().browser()?.version() ?? 'versión no disponible'),
  8  |     Viewport: viewport ? viewport.width + ' × ' + viewport.height : 'No disponible',
  9  |   });
  10 | });
  11 | 
  12 | test('CONTROL-01 — Diferencia de caracteres (fallo deliberado)', async ({ page, caseReport }) => {
  13 |   await page.setContent('<h1>57</h1>');
  14 |   caseReport.input = { tipo: 'Control offline deliberado', texto: '57' };
  15 |   await caseReport.verify(
  16 |     'Comprobar caracteres',
  17 |     { caracteres: '58' },
> 18 |     () => expect(page.getByRole('heading')).toHaveText('58'),
     |                                             ^ Error: expect(locator).toHaveText(expected) failed
  19 |     async () => ({ caracteres: await page.getByRole('heading').innerText() }),
  20 |   );
  21 | });
  22 | 
  23 | test('CONTROL-02 — Timeout (fallo deliberado)', async ({ page }) => {
  24 |   await page.setContent('<h1>offline timeout control</h1>');
  25 |   await page.getByRole('button', { name: 'CONTROL_MISSING_BUTTON' }).click();
  26 | });
  27 | 
  28 | test.skip('CONTROL-03 — Caso omitido deliberadamente', async () => {});
  29 | 
```