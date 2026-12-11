import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTrace, supportsTraceColor, traceData } from '../support/reporting/terminal-trace.ts';
import TerminalReporter from '../support/reporting/terminal-reporter.ts';

test('el color respeta terminal, NO_COLOR y FORCE_COLOR sin depender solo del color', () => {
  assert.equal(supportsTraceColor({}, false), false);
  assert.equal(supportsTraceColor({}, true), true);
  assert.equal(supportsTraceColor({ NO_COLOR: '1', FORCE_COLOR: '1' }, true), false);
  assert.equal(supportsTraceColor({ FORCE_COLOR: '0' }, true), false);
  assert.equal(supportsTraceColor({ TERM: 'dumb' }, true), false);
  const event = {
    level: 'ERROR',
    scope: 'web | WC-02 | intento 1',
    timestamp: '2026-12-11T00:00:00.000Z',
    message: 'Conteo: 58 esperado; 57 obtenido',
  };
  assert.match(formatTrace(event, true), /\u001b\[31m/);
  assert.doesNotMatch(formatTrace(event, false), /\u001b/);
  assert.match(formatTrace(event, false), /ERROR.*WC-02.*58 esperado; 57 obtenido/);
});

test('los datos conservan espacios y saltos, ocultan credenciales y no mutan entradas', () => {
  const input = {
    texto: '  sol\nsol',
    nested: { token: 'privado', password: 'clave' },
    frequencies: [{ word: 'sol', count: 2 }],
  };
  const before = JSON.stringify(input);
  const text = traceData(input);
  assert.match(text, /  sol\\nsol/);
  assert.match(text, /OCULTO/);
  assert.doesNotMatch(text, /privado|clave/);
  assert.equal(JSON.stringify(input), before);
  const circular = { number: 1n };
  circular.self = circular;
  assert.match(traceData(circular), /REFERENCIA REPETIDA/);
  assert.match(traceData('x'.repeat(100), 20), /abreviada/);
  assert.match(
    traceData({
      toJSON() {
        throw new Error('error de serialización');
      },
    }),
    /no serializables/,
  );
});

test('la traza elimina secuencias de terminal y correlaciona cada línea del error', () => {
  const text = formatTrace(
    {
      level: 'ERROR',
      scope: 'WC-02',
      timestamp: 'hora',
      message: '\u001b[2JPaso fallido\nLínea dos',
    },
    false,
  );
  assert.doesNotMatch(text, /\u001b/);
  assert.equal((text.match(/\[WC-02\]/g) || []).length, 2);
});

test('el reporter identifica errores de preparación y tiempo agotado aunque no haya comparación', () => {
  const reporter = new TerminalReporter();
  const events = [];
  reporter.event = (level, scope, message) => events.push({ level, scope, message });
  const scenario = {
    id: 'id',
    title: 'CONTROL-02 — Esperar',
    tags: [],
    annotations: [],
    parent: { project: () => ({ name: 'control' }) },
  };
  const result = {
    retry: 0,
    workerIndex: 2,
    status: 'timedOut',
    duration: 1500,
    errors: [{ message: 'Timeout: no apareció el botón' }],
  };
  reporter.onStepEnd(scenario, result, {
    category: 'pw:api',
    title: 'click en botón',
    duration: 1500,
    error: { message: 'Timeout' },
  });
  reporter.onTestEnd(scenario, result);
  assert.ok(events.some((e) => e.level === 'ERROR' && e.message.includes('click en botón')));
  assert.ok(events.some((e) => e.message.includes('no apareció el botón')));
  assert.ok(events.every((e) => e.scope.includes('intento 1') && e.scope.includes('trabajador 2')));
});
