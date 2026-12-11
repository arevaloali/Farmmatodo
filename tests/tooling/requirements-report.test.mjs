import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requirementsTable } from '../../scripts/lib/requirements-report.mjs';

test('la matriz no acredita casos ausentes, fallidos o sin evidencia', () => {
  const cases = ['WF-01', 'WF-02', 'WF-05', 'WF-07'].map((id) => ({
    name: id + ' — Caso',
    status: 'passed',
    attachments: [{ type: 'text/html', source: id + '.html' }],
  }));
  assert.match(requirementsTable(cases), /Verificado en esta ejecución/);
  for (const changed of [
    cases.slice(1),
    cases.map((c, i) => (i ? c : { ...c, status: 'failed' })),
    cases.map((c, i) => (i ? c : { ...c, attachments: [] })),
  ]) {
    const row = requirementsTable(changed)
      .split('<tr>')
      .find((row) => row.startsWith('<td>4.1'));
    assert.match(row, /No verificado/);
    assert.doesNotMatch(row, /Verificado en esta ejecución/);
  }
});

test('la matriz enlaza la evidencia real y enlaza el repositorio de entrega', () => {
  const html = requirementsTable([
    {
      name: 'WF-01 — Caso',
      status: 'passed',
      steps: [{ attachments: [{ type: 'text/html', source: 'evidencia.html' }] }],
    },
  ]);
  assert.match(html, /href="evidencia.html"/);
  assert.match(html, /Repositorio de entrega; validación remota/);
  const unsafe = requirementsTable([
    {
      name: 'WF-01 — Caso',
      status: 'passed',
      attachments: [{ type: 'text/html', source: '../../externo.html' }],
    },
  ]);
  assert.doesNotMatch(unsafe, /href="[^\"]*externo.html/);
});
