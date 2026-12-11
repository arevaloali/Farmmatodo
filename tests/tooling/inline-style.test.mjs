import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inlineReportStyles } from '../support/reporting/inline-style.ts';

test('aplica tipografía y paleta sin depender de etiquetas style', () => {
  const html = inlineReportStyles(
    '<h2>Caso</h2><table><thead><tr><th>Campo</th></tr></thead></table>',
    ':root { --navy: #001e62; --pale: #e4f2ff; }',
  );
  assert.match(html, /Helvetica, Arial/);
  assert.match(html, /background:#001e62/);
  assert.match(html, /background:#e4f2ff/);
  assert.ok(!html.includes('<style>'));
});

test('conserva el color de diferencia y el texto escapado', () => {
  const html = inlineReportStyles(
    '<tr data-difference="true" style="background:#fff0f0;border-left:4px solid #b00020"><td>&lt;script&gt;</td></tr>',
    '',
  );
  assert.match(html, /data-difference="true"/);
  assert.match(html, /background:#fff0f0/);
  assert.match(html, /border-left:4px solid #b00020/);
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
});
