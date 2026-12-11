import { test } from '../support/reporting-test.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countWords } from '../../src/domain/text/word-frequency.js';

const exampleFilePath = resolve(
  fileURLToPath(new URL('../..', import.meta.url)),
  'fixtures/text/example.txt',
);
const exampleText =
  'farmatodo farmatodo farmatodo farmatodo farmatodo cuida cuida tu salud\nfarmatodo cuida toda tu salud';
const expectedExample = {
  words: 14,
  characters: 99,
  frequencies: [
    { word: 'farmatodo', count: 6 },
    { word: 'cuida', count: 3 },
    { word: 'salud', count: 2 },
    { word: 'tu', count: 2 },
    { word: 'toda', count: 1 },
  ],
};

test('WF-01 — Reproducir el ejemplo de 14 palabras y 99 caracteres', async ({ caseReport }) => {
  await caseReport.compare(
    'Verificar el contenido del archivo de ejemplo',
    { archivo: 'fixtures/text/example.txt' },
    exampleText,
    () => readFileSync(exampleFilePath, 'utf8').trimEnd(),
  );
  await caseReport.compare('Contar el texto del ejemplo', exampleText, expectedExample, () =>
    countWords(exampleText),
  );
  await caseReport.compare(
    'Contar el archivo de ejemplo',
    { archivo: 'fixtures/text/example.txt' },
    expectedExample,
    () => countWords(readFileSync(exampleFilePath, 'utf8')),
  );
});

test('WF-02 — Conservar espacios sin producir palabras vacías', async ({ caseReport }) => {
  await caseReport.compare(
    'Contar una entrada vacía',
    '',
    { words: 0, characters: 0, frequencies: [] },
    () => countWords(''),
  );
  const input = '  \t\r\n';
  await caseReport.compare(
    'Incluir espacios y tabulaciones, excluir CR/LF',
    input,
    { words: 0, characters: 3, frequencies: [] },
    () => countWords(input),
  );
});

test('WF-03 — Normalizar mayúsculas y Unicode conservando tildes', async ({ caseReport }) => {
  const input = 'ÁRBOL a\u0301rbol 😀 東京';
  await caseReport.compare(
    'Agrupar equivalentes canónicos y contar puntos de código',
    input,
    {
      words: 3,
      characters: 17,
      frequencies: [
        { word: 'árbol', count: 2 },
        { word: '東京', count: 1 },
      ],
    },
    () => countWords(input),
  );
  await caseReport.compare(
    'Distinguir palabras con tilde',
    'SI sí',
    [
      { word: 'si', count: 1 },
      { word: 'sí', count: 1 },
    ],
    () => countWords('SI sí').frequencies,
  );
});

test('WF-04 — Resolver empates por orden alfabético español', async ({ caseReport }) => {
  const expected = [
    { word: 'avión', count: 1 },
    { word: 'nube', count: 1 },
    { word: 'ñandú', count: 1 },
    { word: 'oso', count: 1 },
    { word: 'zapato', count: 1 },
  ];
  for (const input of ['zapato oso ñandú nube avión', 'avión nube ñandú oso zapato']) {
    await caseReport.compare(
      'Ordenar frecuencias independientemente del orden de entrada',
      input,
      expected,
      () => countWords(input).frequencies,
    );
  }
});

test('WF-05 — Excluir CR, LF y CRLF del conteo de caracteres', async ({ caseReport }) => {
  const input = 'uno\rdos\ntres\r\nuno';
  await caseReport.compare(
    'Separar palabras por saltos de línea',
    input,
    {
      words: 4,
      characters: 13,
      frequencies: [
        { word: 'uno', count: 2 },
        { word: 'dos', count: 1 },
        { word: 'tres', count: 1 },
      ],
    },
    () => countWords(input),
  );
});

test('WF-06 — Separar palabras por puntuación y símbolos', async ({ caseReport }) => {
  const input = '¡Hola,hola! ¿QA? API/E2E—QA_42.';
  await caseReport.compare(
    'Contar palabras entre signos y símbolos',
    input,
    {
      words: 7,
      characters: 31,
      frequencies: [
        { word: 'hola', count: 2 },
        { word: 'qa', count: 2 },
        { word: '42', count: 1 },
        { word: 'api', count: 1 },
        { word: 'e2e', count: 1 },
      ],
    },
    () => countWords(input),
  );
  await caseReport.compare(
    'No producir palabras para símbolos solos',
    '...—😀',
    0,
    () => countWords('...—😀').words,
  );
});
