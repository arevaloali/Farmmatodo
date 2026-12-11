import { createBdd, type DataTable } from 'playwright-bdd';
import { test } from '../../support/fixtures.js';

const { Given, When, Then } = createBdd(test);

Given(
  'que el editor está disponible con la configuración predeterminada',
  async ({ analyzeTextTask }) => {
    await analyzeTextTask.startWithDefaultSettings();
  },
);

Given('que el texto actual es {string}', async ({ analyzeTextTask, caseReport }, text: string) => {
  caseReport.input = { texto: text };
  await analyzeTextTask.analyze(text);
});

When('analizo el texto {string}', async ({ analyzeTextTask, caseReport }, text: string) => {
  caseReport.input = { texto: text };
  await analyzeTextTask.analyze(text);
});

When('analizo el siguiente texto:', async ({ analyzeTextTask, caseReport }, text: string) => {
  caseReport.input = { texto: text };
  await analyzeTextTask.analyze(text);
});

When(
  'reemplazo el contenido por {string}',
  async ({ analyzeTextTask, caseReport }, text: string) => {
    caseReport.input = { operacion: 'Reemplazar', anterior: caseReport.input, texto: text };
    await analyzeTextTask.replaceText(text);
  },
);

When('borro todo el contenido', async ({ analyzeTextTask, caseReport }) => {
  caseReport.input = { operacion: 'Borrar', anterior: caseReport.input, texto: '' };
  await analyzeTextTask.clear();
});

Then(
  'se muestra(n) {int} palabra(s) y {int} caracteres',
  async ({ wordCounterPage, caseReport }, expectedWords: number, expectedCharacters: number) => {
    await caseReport.verify(
      'Comprobar palabras y caracteres',
      { palabras: String(expectedWords), caracteres: String(expectedCharacters) },
      () => wordCounterPage.expectCounts(expectedWords, expectedCharacters),
      () => wordCounterPage.readCounts(),
    );
  },
);

Then('no se muestran palabras en la densidad', async ({ wordCounterPage, caseReport }) => {
  await caseReport.verify(
    'Comprobar densidad vacía',
    [],
    () => wordCounterPage.expectTopKeywords([]),
    () => wordCounterPage.readTopKeywords(),
  );
});

Then(
  'las palabras más frecuentes aparecen en este orden:',
  async ({ wordCounterPage, caseReport }, table: DataTable) => {
    const expectedKeywords = table
      .hashes()
      .map((row) => ({ word: row.palabra, occurrences: Number(row.repeticiones) }));
    await caseReport.verify(
      'Comparar el ranking de palabras y repeticiones',
      expectedKeywords,
      () => wordCounterPage.expectTopKeywords(expectedKeywords),
      () => wordCounterPage.readTopKeywords(),
    );
  },
);
