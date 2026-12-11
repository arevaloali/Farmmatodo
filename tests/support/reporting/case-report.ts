import { expect, test, type TestFixture, type TestInfo } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { platform, release } from 'node:os';
import { readFileSync } from 'node:fs';

const reportBrand =
  '<div style="background:white;padding:16px;margin-bottom:16px"><img alt="Farmatodo" width="180" height="35" src="data:image/png;base64,' +
  readFileSync(new URL('../../../assets/farmatodo-logo.png', import.meta.url)).toString('base64') +
  '"><p>Prueba técnica QA · Alix Arevalo. Documento de evaluación; no es un informe oficial de Farmatodo.</p></div>';
const reportStyle = readFileSync(new URL('../../../assets/report.css', import.meta.url), 'utf8');
import { renderCase, type Comparison } from './render-case.js';
import { TerminalTrace } from './terminal-trace.js';
import { inlineReportStyles } from './inline-style.js';

const areaName = (project: string): string =>
  ({
    chromium: 'WordCounter — Web',
    unit: 'Contador — Dominio',
    integration: 'Contador — CLI',
    control: 'Control offline — Fallos intencionales',
  })[project] ?? project;

export class CaseReport {
  readonly comparisons: Comparison[] = [];
  readonly context: Record<string, unknown>;
  private currentInput: unknown = '';
  get input(): unknown {
    return this.currentInput;
  }
  set input(value: unknown) {
    this.currentInput = value;
    this.trace.data('Entrada del escenario', value);
  }
  private readonly trace: TerminalTrace;
  constructor(private readonly testInfo: TestInfo) {
    const timestamp = new Date();
    const id =
      testInfo.tags.find((tag) => /^@WC-\d+$/.test(tag))?.slice(1) ??
      testInfo.title.split(' — ')[0];
    this.trace = new TerminalTrace(
      testInfo.project.name +
        ' | ' +
        id +
        ' | intento ' +
        (testInfo.retry + 1) +
        ' | trabajador ' +
        testInfo.workerIndex,
    );
    this.context = {
      'Inicio UTC': timestamp.toISOString(),
      'Inicio Colombia': new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'medium',
        timeStyle: 'long',
      }).format(timestamp),
      'Zona horaria': 'America/Bogota (UTC-05:00)',
      Node: process.version,
      'Sistema operativo': platform() + ' ' + release(),
      Proyecto: testInfo.project.name,
      'Revisión del código':
        process.env.QA_REVISION ?? 'No disponible: ejecución sin revisión Git registrada',
      URL: 'No aplica: prueba local',
      Navegador: 'No aplica: prueba local',
      Viewport: 'No aplica: prueba local',
    };
  }

  async compare<T>(
    label: string,
    input: unknown,
    expected: unknown,
    read: () => T | Promise<T>,
    assertion?: (actual: T) => void | Promise<void>,
    criteria?: Comparison['criteria'],
  ): Promise<void> {
    await test.step(label, async () => {
      const started = performance.now();
      this.trace.data('Entrada recibida', input);
      this.trace.data('Resultado esperado', expected);
      let received = false;
      const comparison: Comparison = {
        label,
        input,
        expected,
        actual: 'No disponible: la operación no devolvió un resultado',
        status: 'fallido',
        ...(criteria ? { criteria } : {}),
      };
      this.comparisons.push(comparison);
      try {
        const actual = await read();
        comparison.actual = actual;
        received = true;
        this.trace.data('Resultado obtenido', actual);
        if (assertion) await assertion(actual);
        else expect(actual as unknown).toEqual(expected);
        comparison.status = 'aprobado';
      } catch (error) {
        comparison.error = error instanceof Error ? error.message : String(error);
        if (!received) this.trace.data('Resultado obtenido', comparison.actual);
        this.trace.write(
          'ERROR',
          label + ' (' + Math.round(performance.now() - started) + ' ms): ' + comparison.error,
        );
        throw error;
      }
    });
  }

  async verify(
    label: string,
    expected: unknown,
    assertion: () => Promise<void>,
    read: () => Promise<unknown>,
  ): Promise<void> {
    const started = performance.now();
    this.trace.write('PASO', label);
    this.trace.data('Entrada recibida', this.input);
    this.trace.data('Resultado esperado', expected);
    // Leer después de la espera evita registrar el contador antes de que se actualice.
    let failure: unknown;
    try {
      await assertion();
    } catch (error) {
      failure = error;
    }
    let actual: unknown;
    try {
      actual = await read();
    } catch (error) {
      actual = { noDisponible: error instanceof Error ? error.message : String(error) };
      if (!failure) failure = error;
    }
    this.trace.data('Resultado obtenido', actual);
    this.trace.write(
      failure ? 'ERROR' : 'OK',
      label +
        ' (' +
        Math.round(performance.now() - started) +
        ' ms)' +
        (failure ? ': ' + (failure instanceof Error ? failure.message : String(failure)) : ''),
    );
    this.comparisons.push({
      label,
      input: this.input,
      expected,
      actual,
      status: failure ? 'fallido' : 'aprobado',
      ...(failure ? { error: failure instanceof Error ? failure.message : String(failure) } : {}),
    });
    if (failure) throw failure;
  }

  async publish(): Promise<void> {
    const id = this.testInfo.tags.find((tag) => /^@WC-\d+$/.test(tag))?.slice(1);
    const title = id ? id + ' — ' + this.testInfo.title : this.testInfo.title;
    const area = areaName(this.testInfo.project.name);
    this.context['Estado de ejecución'] = this.testInfo.status;
    const html = inlineReportStyles(
      reportBrand + renderCase(title, area, this.comparisons, this.context),
      reportStyle,
    );
    await allure.descriptionHtml(html);
    await this.testInfo.attach('Entrada, esperado y obtenido', {
      body: html,
      contentType: 'text/html',
    });
    await this.testInfo.attach('Comparaciones verificables JSON', {
      body: JSON.stringify(
        { title, area, context: this.context, comparisons: this.comparisons },
        null,
        2,
      ),
      contentType: 'application/json',
    });
  }
}

export interface ReportingFixtures {
  caseReport: CaseReport;
}

export const caseReportFixture: [TestFixture<CaseReport, object>, { auto: true }] = [
  async ({}, use, testInfo) => {
    const id = testInfo.tags.find((tag) => /^@WC-\d+$/.test(tag))?.slice(1);
    if (id) await allure.displayName(id + ' — ' + testInfo.title);
    const area = areaName(testInfo.project.name);
    await allure.parentSuite(area);
    await allure.suite(
      testInfo.project.name === 'control'
        ? 'Verificación del arnés'
        : testInfo.project.name === 'chromium'
          ? 'Estadísticas del texto'
          : 'Frecuencias de palabras',
    );
    const report = new CaseReport(testInfo);
    try {
      await use(report);
    } finally {
      await report.publish();
    }
  },
  { auto: true },
];
