import { architectureViolations } from './lib/architecture.js';

const violations = architectureViolations(process.cwd());
if (violations.length) throw new Error(violations.join('\n'));
console.log('Dependencias estáticas, reexports e imports dinámicos literales verificados');
