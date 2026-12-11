import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { architectureViolations } from '../../scripts/lib/architecture.ts';

function project(callback) {
  const root = mkdtempSync(join(tmpdir(), 'farmatodo-architecture-'));
  for (const layer of ['domain', 'infrastructure', 'application', 'cli'])
    mkdirSync(join(root, 'src', layer), { recursive: true });
  const write = (file, source) => writeFileSync(join(root, 'src', file), source);
  try {
    callback(root, write);
  } finally {
    rmSync(root, { recursive: true });
  }
}
test('permite imports relativos dentro del dominio', () =>
  project((root, write) => {
    write('domain/helper.ts', 'export const value = 1;');
    write('domain/main.ts', "import { value } from './helper.js';");
    assert.deepEqual(architectureViolations(root), []);
  }));
test('rechaza reexport de infraestructura desde dominio', () =>
  project((root, write) => {
    write('infrastructure/ui.ts', 'export const value = 1;');
    write('domain/main.ts', "export * from '../infrastructure/ui.js';");
    assert.match(architectureViolations(root).join(), /prohibida/);
  }));
test('rechaza import dinámico que cruza capas', () =>
  project((root, write) => {
    write('application/task.ts', 'export const value = 1;');
    write('domain/main.ts', "const task = import('../application/task.js');");
    assert.match(architectureViolations(root).join(), /prohibida/);
  }));
test('rechaza dependencias no verificables e IO global', () =>
  project((root, write) => {
    write('domain/main.ts', 'const task = import(variable); console.log(process.cwd());');
    assert.equal(architectureViolations(root).length, 3);
  }));

test('permite filesystem en CLI pero no en dominio', () =>
  project((root, write) => {
    write('cli/main.ts', "import { readFileSync } from 'node:fs';");
    assert.deepEqual(architectureViolations(root), []);
    write('domain/main.ts', "import { readFileSync } from 'node:fs';");
    assert.match(architectureViolations(root).join(), /externa prohibida/);
  }));

test('resuelve aliases antes de validar la capa destino', () =>
  project((root, write) => {
    writeFileSync(
      join(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          baseUrl: '.',
          paths: { '@ui/*': ['src/infrastructure/*'] },
        },
      }),
    );
    write('infrastructure/view.ts', 'export const value = 1;');
    write('domain/main.ts', "import { value } from '@ui/view';");
    assert.match(architectureViolations(root).join(), /prohibida/);
  }));

test('detecta import de tipos que cruza capas', () =>
  project((root, write) => {
    write('infrastructure/view.ts', 'export interface View {}');
    write('domain/main.ts', "type View = import('../infrastructure/view.js').View;");
    assert.match(architectureViolations(root).join(), /prohibida/);
  }));
