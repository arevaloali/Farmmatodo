import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  TestStep,
  FullResult,
  TestError,
} from '@playwright/test/reporter';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { formatTrace, supportsTraceColor, type TraceLevel } from './terminal-trace.js';

const stepName = (step: TestStep): string =>
  ({ 'Before Hooks': 'Preparación del caso', 'After Hooks': 'Limpieza y adjuntos' })[step.title] ??
  step.title;

const statusName: Record<string, string> = {
  passed: 'Aprobado',
  failed: 'Fallido',
  timedOut: 'Tiempo agotado',
  timedout: 'Tiempo agotado',
  skipped: 'Omitido',
  interrupted: 'Interrumpido',
};

/** El reporter observa el runner; no cambia resultados ni decide si una prueba aprueba. */
export default class TerminalReporter implements Reporter {
  private readonly color = supportsTraceColor(process.env, Boolean(process.stdout.isTTY));
  private logFile = '';
  private readonly failures = new Map<string, string>();
  private readonly counts = new Map<string, number>();

  printsToStdio(): boolean {
    return true;
  }

  private scope(test: TestCase, result: TestResult): string {
    const id =
      test.tags.find((tag) => /^@WC-\d+$/.test(tag))?.slice(1) ?? test.title.split(' — ')[0];
    return (
      (test.parent.project()?.name ?? 'suite') +
      ' | ' +
      id +
      ' | intento ' +
      (result.retry + 1) +
      ' | trabajador ' +
      result.workerIndex
    );
  }

  private output(text: string): void {
    process.stdout.write(text);
    if (this.logFile) appendFileSync(this.logFile, stripVTControlCharacters(text));
  }

  private event(level: TraceLevel, scope: string, message: string): void {
    this.output(formatTrace({ level, scope, message }, this.color));
  }

  onBegin(_configuration: FullConfig, suite: Suite): void {
    const directory = resolve(process.env.QA_RUN_DIR ?? 'reports/latest');
    mkdirSync(directory, { recursive: true });
    this.logFile = resolve(directory, 'terminal.log');
    writeFileSync(this.logFile, '');
    this.event(
      'INICIO',
      'suite',
      suite.allTests().length + ' casos descubiertos. Hora UTC. Registro: ' + this.logFile,
    );
  }

  onTestBegin(test: TestCase, result: TestResult): void {
    this.event('INICIO', this.scope(test, result), test.title);
  }

  onStepBegin(test: TestCase, result: TestResult, step: TestStep): void {
    if (step.category === 'test.step' || step.category === 'hook')
      this.event('PASO', this.scope(test, result), stepName(step));
  }

  onStepEnd(test: TestCase, result: TestResult, step: TestStep): void {
    if (step.error && !this.failures.has(test.id + ':' + result.retry))
      this.failures.set(test.id + ':' + result.retry, step.title);
    if (step.category === 'test.step' || step.category === 'hook')
      this.event(
        step.error ? 'ERROR' : 'OK',
        this.scope(test, result),
        stepName(step) + ' (' + step.duration + ' ms)',
      );
  }

  onStdOut(chunk: string | Buffer): void {
    this.output(chunk.toString());
  }
  onStdErr(chunk: string | Buffer): void {
    this.output(chunk.toString());
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const scope = this.scope(test, result);
    this.counts.set(result.status, (this.counts.get(result.status) ?? 0) + 1);
    this.event(
      result.status === 'passed' ? 'OK' : result.status === 'skipped' ? 'AVISO' : 'ERROR',
      scope,
      (statusName[result.status] ?? result.status) +
        ' (' +
        result.duration +
        ' ms).' +
        (this.failures.has(test.id + ':' + result.retry)
          ? ' Paso con error: ' + this.failures.get(test.id + ':' + result.retry)
          : ''),
    );
    for (const error of result.errors)
      this.event('ERROR', scope, error.message ?? error.value ?? 'Error sin mensaje');
    if (result.status === 'skipped')
      for (const note of test.annotations.filter((a) => a.type === 'skip'))
        this.event('AVISO', scope, note.description ?? 'Omisión declarada en el escenario');
  }

  onError(error: TestError): void {
    this.event('ERROR', 'runner', error.message ?? error.value ?? 'Error fuera de un caso');
  }

  onEnd(result: FullResult): void {
    this.event(
      'RESUMEN',
      'suite',
      (statusName[result.status] ?? result.status) +
        '. Intentos: ' +
        [...this.counts]
          .map(([status, count]) => (statusName[status] ?? status) + '=' + count)
          .join(', ') +
        '. Duración: ' +
        Math.round(result.duration) +
        ' ms.',
    );
  }
}
