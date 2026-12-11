import { test, expect } from '../support/reporting-test.js';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const projectRoot = fileURLToPath(new URL('../..', import.meta.url));
const require = createRequire(import.meta.url);
const exampleFilePath = resolve(projectRoot, 'fixtures/text/example.txt');

function runWordFrequencyCli(args: string[]) {
  const environment = { ...process.env };
  delete environment.FORCE_COLOR;
  const result = spawnSync(
    process.execPath,
    [
      '--import',
      require.resolve('tsx'),
      resolve(projectRoot, 'src/cli/word-frequency.ts'),
      ...args,
    ],
    { encoding: 'utf8', env: environment },
  );
  return {
    codigoSalida: result.status,
    salida: result.stdout,
    error: result.stderr,
    errorProceso: result.error?.message ?? null,
  };
}

test('WF-07 — Imprimir el histograma del archivo UTF-8', async ({ caseReport }) => {
  await caseReport.compare(
    'Leer el archivo y comprobar la salida completa',
    {
      archivo: 'fixtures/text/example.txt',
      texto:
        'farmatodo farmatodo farmatodo farmatodo farmatodo cuida cuida tu salud\nfarmatodo cuida toda tu salud',
    },
    {
      codigoSalida: 0,
      error: '',
      errorProceso: null,
      salida: '14 words\n99 characters\nfarmatodo: 6\ncuida: 3\nsalud: 2\ntu: 2\ntoda: 1\n',
    },
    () => runWordFrequencyCli([exampleFilePath]),
  );
});

test('WF-08 — Rechazar argumentos incorrectos con instrucciones de uso', async ({ caseReport }) => {
  for (const args of [[], [exampleFilePath, exampleFilePath]]) {
    await caseReport.compare(
      'Rechazar cantidad de argumentos inválida',
      { argumentos: args },
      {
        codigoSalida: 1,
        salida: '',
        error: 'Uso: word-frequency <archivo UTF-8>\n',
        errorProceso: null,
      },
      () => runWordFrequencyCli(args),
    );
  }
});

test('WF-09 — Informar archivo inexistente sin salida parcial', async ({ caseReport }) => {
  const path = resolve(projectRoot, 'fixtures/text/does-not-exist.txt');
  await caseReport.compare(
    'Rechazar archivo ausente y conservar el diagnóstico',
    {
      archivo: 'fixtures/text/does-not-exist.txt',
    },
    {
      codigoSalida: 1,
      salida: '',
      errorProceso: null,
      error:
        'Debe contener «No se pudo leer el archivo UTF-8:» y «ENOENT»; no se exige una ruta absoluta fija.',
    },
    () => runWordFrequencyCli([path]),
    (actual) => {
      expect(actual.codigoSalida).toBe(1);
      expect(actual.salida).toBe('');
      expect(actual.errorProceso).toBeNull();
      expect(actual.error).toContain('No se pudo leer el archivo UTF-8:');
      expect(actual.error).toContain('ENOENT');
    },
    { error: { containsAll: ['No se pudo leer el archivo UTF-8:', 'ENOENT'] } },
  );
});
