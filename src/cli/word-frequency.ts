import { readFileSync } from 'node:fs';
import { countWords } from '../domain/text/word-frequency.js';

const args = process.argv.slice(2);
if (args.length !== 1) {
  process.stderr.write('Uso: word-frequency <archivo UTF-8>\n');
  process.exitCode = 1;
} else {
  try {
    const result = countWords(readFileSync(args[0], 'utf8'));
    process.stdout.write(
      [
        `${result.words} words`,
        `${result.characters} characters`,
        ...result.frequencies.map(({ word, count }) => `${word}: ${count}`),
      ].join('\n') + '\n',
    );
  } catch (error) {
    process.stderr.write(
      `No se pudo leer el archivo UTF-8: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  }
}
