import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCase, visibleText, differences } from '../support/reporting/render-case.ts';

test('muestra entrada y valores diferentes sin sustituir obtenido por esperado', () => {
  const html = renderCase('WC-02', 'Web', [
    {
      label: 'Contadores',
      input: 'apple',
      expected: { words: 1 },
      actual: { words: 0 },
      status: 'fallido',
      error: 'original error',
    },
  ]);
  assert.match(html, /Entrada/);
  assert.match(html, /Esperado/);
  assert.match(html, /Obtenido/);
  assert.match(html, /<th>Palabras<\/th>/);
  assert.match(html, />1<\/pre>/);
  assert.match(html, />0<\/pre>/);
  assert.match(html, /original error/);
});

test('escapa HTML del texto analizado y conserva caracteres especiales', () => {
  const html = renderCase('Caso', 'Web', [
    {
      label: 'Entrada especial',
      input: '<script>alert("x")</script> café',
      expected: [],
      actual: [],
      status: 'aprobado',
    },
  ]);
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /café/);
});

test('expone palabra y frecuencia esperada y obtenida en una tabla legible', () => {
  const html = renderCase('WC-02', 'Web', [
    {
      label: 'Densidad',
      input: 'apple apple',
      expected: [{ word: 'apple', occurrences: 2 }],
      actual: [{ word: 'banana', occurrences: 1 }],
      status: 'fallido',
    },
  ]);
  assert.match(html, /Repeticiones esperadas/);
  assert.match(html, /Palabra obtenida/);
  assert.match(html, /banana/);
});

test('no inventa resultados si falla la preparación antes de comprobar', () => {
  assert.match(renderCase('Caso', 'Web', []), /El caso terminó antes de obtener resultados/);
});

test('representa espacios y saltos sin modificar el original', () => {
  assert.equal(visibleText('  \t\r\n'), '␠␠\\t\\r\\n\n');
  assert.equal(visibleText(''), '∅ (texto vacío)');
});

test('muestra contexto y conclusión sin atribuir éxito a una ejecución fallida', () => {
  const html = renderCase(
    'Caso',
    'Dominio',
    [
      {
        label: 'Contar',
        input: 'uno',
        expected: 1,
        actual: 1,
        status: 'aprobado',
      },
    ],
    { Node: 'v24.24.0', 'Estado de ejecución': 'failed', 'Revisión del código': 'No disponible' },
  );
  assert.match(html, /Contexto de ejecución/);
  assert.match(html, /v24.24.0/);
  assert.match(html, /fallo adicional/);
  assert.ok(!html.includes('Aprobaron las '));
});

test('no duplica el ranking como un bloque JSON', () => {
  const html = renderCase('Caso', 'Web', [
    {
      label: 'Densidad',
      input: 'apple',
      expected: [{ word: 'apple', occurrences: 1 }],
      actual: [{ word: 'apple', occurrences: 1 }],
      status: 'aprobado',
    },
  ]);
  assert.match(html, /Palabra obtenida/);
  assert.ok(!html.includes('&quot;occurrences&quot;'));
});

test('expone campos adicionales obtenidos y frecuencias de dominio legibles', () => {
  const html = renderCase('Caso', 'Dominio', [
    {
      label: 'Contar',
      input: 'uno',
      expected: { words: 1, frequencies: [{ word: 'uno', count: 1 }] },
      actual: { words: 1, characters: 3, frequencies: [{ word: 'uno', count: 1 }] },
      status: 'fallido',
    },
  ]);
  assert.match(html, /Caracteres/);
  assert.match(html, /No disponible/);
  assert.match(html, /Repeticiones obtenidas/);
});

test('destaca solo la fila discrepante y resume los valores concretos', () => {
  const comparison = {
    label: 'Contar',
    input: 'texto',
    expected: { palabras: '9', caracteres: '58' },
    actual: { palabras: '9', caracteres: '57' },
    status: 'fallido',
  };
  assert.equal(differences(comparison).length, 1);
  assert.equal(differences(comparison)[0].field, 'Caracteres');
  const html = renderCase('Caso', 'Web', [comparison]);
  assert.equal((html.match(/data-difference="true"/g) ?? []).length, 1);
  assert.match(html, /Caracteres: esperado «58»; obtenido «57»/);
  assert.match(html, /DIFERENCIA/);
});

test('no marca como diferente una condición parcial que sí se cumple', () => {
  const comparison = {
    label: 'CLI',
    input: [],
    expected: { codigoSalida: 1, error: 'Debe contener ENOENT' },
    actual: { codigoSalida: 0, error: 'No existe el archivo: ENOENT' },
    status: 'fallido',
    criteria: { error: { containsAll: ['ENOENT'] } },
  };
  assert.deepEqual(
    differences(comparison).map((item) => item.field),
    ['Código de salida'],
  );
});

test('no inventa diferencias en valores iguales cuando falla otra condición', () => {
  const html = renderCase('Caso', 'Web', [
    {
      label: 'Visibilidad',
      input: '',
      expected: 0,
      actual: 0,
      status: 'fallido',
      error: 'Elemento oculto',
    },
  ]);
  assert.ok(!html.includes('data-difference="true"'));
  assert.match(html, /condición adicional/);
});

test('presenta claves y estado en español sin modificar los datos originales', () => {
  const expected = { words: 1, characters: 3, frequencies: [{ word: 'sol', occurrences: 1 }] };
  const before = JSON.stringify(expected);
  const html = renderCase(
    'Caso',
    'Dominio',
    [{ label: 'Contar', input: { texto: 'sol' }, expected, actual: expected, status: 'aprobado' }],
    { 'Estado de ejecución': 'passed' },
  );
  assert.match(html, /Palabras/);
  assert.match(html, /Caracteres/);
  assert.match(html, /Palabra esperada/);
  assert.match(html, /Repeticiones obtenidas/);
  assert.match(html, /Aprobado/);
  assert.doesNotMatch(html, />passed<|>occurrences<|>word<|>words</);
  assert.equal(JSON.stringify(expected), before);
});
