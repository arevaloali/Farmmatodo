export interface Comparison {
  label: string;
  input: unknown;
  expected: unknown;
  actual: unknown;
  status: 'aprobado' | 'fallido';
  error?: string;
  criteria?: Record<string, { containsAll: string[] }>;
}

export interface ExecutionContext {
  [field: string]: unknown;
}

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character]!,
  );
}

const names: Record<string, string> = {
  words: 'Palabras',
  palabras: 'Palabras',
  characters: 'Caracteres',
  caracteres: 'Caracteres',
  frequencies: 'Frecuencias',
  word: 'Palabra',
  count: 'Repeticiones',
  occurrences: 'Repeticiones',
  codigoSalida: 'Código de salida',
  salida: 'Salida estándar',
  error: 'Diagnóstico de error',
  errorProceso: 'Error al iniciar el proceso',
  texto: 'Texto',
  archivo: 'Archivo',
  argumentos: 'Argumentos',
  operacion: 'Operación',
  anterior: 'Estado anterior',
};

export function visibleText(text: string): string {
  return text === ''
    ? '∅ (texto vacío)'
    : text.replace(/ /g, '␠').replace(/\t/g, '\\t').replace(/\r/g, '\\r').replace(/\n/g, '\\n\n');
}

function valueHtml(value: unknown): string {
  if (value === undefined) return '<em>No disponible</em>';
  if (value === null) return 'Ninguno';
  if (value === '') return '<em>Vacío (0 caracteres)</em>';
  if (Array.isArray(value) && !value.length) return 'Lista vacía';
  return (
    '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
    escapeHtml(typeof value === 'string' ? value : JSON.stringify(value)) +
    '</pre>'
  );
}

function fields(value: unknown, prefix = ''): Map<string, unknown> {
  const result = new Map<string, unknown>();
  if (value !== null && typeof value === 'object' && Object.keys(value).length) {
    for (const [key, child] of Object.entries(value)) {
      const label = Array.isArray(value) ? 'Posición ' + (Number(key) + 1) : (names[key] ?? key);
      for (const [path, leaf] of fields(child, prefix ? prefix + ' · ' + label : label))
        result.set(path, leaf);
    }
  } else result.set(prefix || 'Resultado', value);
  return result;
}

interface Difference {
  field: string;
  expected: unknown;
  actual: unknown;
}
function isDifferent(
  field: string,
  expected: unknown,
  actual: unknown,
  criteria: Comparison['criteria'] = {},
): boolean {
  const rule = Object.entries(criteria).find(([key]) => (names[key] ?? key) === field)?.[1];
  if (rule)
    return (
      typeof actual !== 'string' || !rule.containsAll.every((fragment) => actual.includes(fragment))
    );
  return JSON.stringify(expected) !== JSON.stringify(actual);
}

export function differences(comparison: Comparison): Difference[] {
  if (comparison.status !== 'fallido') return [];
  const expected = fields(comparison.expected);
  const actual = fields(comparison.actual);
  return [...new Set([...expected.keys(), ...actual.keys()])]
    .filter((field) =>
      isDifferent(field, expected.get(field), actual.get(field), comparison.criteria),
    )
    .map((field) => ({ field, expected: expected.get(field), actual: actual.get(field) }));
}

const rowStyle = ' data-difference="true" style="background:#fff0f0;border-left:4px solid #b00020"';
function summaryValue(value: unknown): string {
  const text =
    value === undefined
      ? 'no disponible'
      : typeof value === 'string'
        ? '«' + visibleText(value).replace(/\n/g, '') + '»'
        : JSON.stringify(value);
  return text.length > 160 ? text.slice(0, 157) + '…' : text;
}
function differenceConclusion(comparison: Comparison): string {
  const items = differences(comparison);
  return items.length
    ? items
        .map(
          (item) =>
            item.field +
            ': esperado ' +
            summaryValue(item.expected) +
            '; obtenido ' +
            summaryValue(item.actual),
        )
        .join('. ')
    : 'Falló una condición adicional sin diferencias en los valores capturados; consulte el error original.';
}

function fieldTable(
  expected: unknown,
  actual: unknown,
  failed = false,
  criteria: Comparison['criteria'] = {},
): string {
  const wanted = fields(expected);
  const observed = fields(actual);
  const keys = [...new Set([...wanted.keys(), ...observed.keys()])];
  return (
    '<table><thead><tr><th>Campo</th><th>Esperado</th><th>Obtenido</th><th>Revisión</th></tr></thead><tbody>' +
    keys
      .map(
        (key) =>
          '<tr' +
          (failed && isDifferent(key, wanted.get(key), observed.get(key), criteria)
            ? rowStyle
            : '') +
          '><th>' +
          escapeHtml(key) +
          '</th><td>' +
          valueHtml(wanted.get(key)) +
          '</td><td>' +
          valueHtml(observed.get(key)) +
          '</td><td>' +
          (failed && isDifferent(key, wanted.get(key), observed.get(key), criteria)
            ? '<strong>DIFERENCIA</strong>'
            : 'Conforme') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}

function isFrequencyList(
  value: unknown,
): value is Array<{ word: string; occurrences?: number; count?: number }> {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        'word' in item &&
        ('occurrences' in item || 'count' in item),
    )
  );
}

function frequencyTable(expected: unknown[], actual: unknown[], failed = false): string {
  if (!expected.length && !actual.length)
    return fieldTable('Sin palabras frecuentes', 'Sin palabras frecuentes');
  const size = Math.max(expected.length, actual.length);
  return (
    '<h4>Orden de frecuencia de palabras</h4><table><thead><tr><th>Posición</th><th>Palabra esperada</th><th>Repeticiones esperadas</th><th>Palabra obtenida</th><th>Repeticiones obtenidas</th><th>Revisión</th></tr></thead><tbody>' +
    Array.from({ length: size }, (_, index) => {
      const wanted = expected[index] as
        | { word?: unknown; occurrences?: unknown; count?: unknown }
        | undefined;
      const observed = actual[index] as
        | { word?: unknown; occurrences?: unknown; count?: unknown }
        | undefined;
      const different =
        JSON.stringify(wanted?.word) !== JSON.stringify(observed?.word) ||
        JSON.stringify(wanted?.occurrences ?? wanted?.count) !==
          JSON.stringify(observed?.occurrences ?? observed?.count);
      return (
        '<tr' +
        (failed && different ? rowStyle : '') +
        '><td>' +
        (index + 1) +
        '</td><td>' +
        valueHtml(wanted?.word) +
        '</td><td>' +
        valueHtml(wanted?.occurrences ?? wanted?.count) +
        '</td><td>' +
        valueHtml(observed?.word) +
        '</td><td>' +
        valueHtml(observed?.occurrences ?? observed?.count) +
        '</td><td>' +
        (failed && different ? '<strong>DIFERENCIA</strong>' : 'Conforme') +
        '</td></tr>'
      );
    }).join('') +
    '</tbody></table>'
  );
}

function comparisonTable(expected: unknown, actual: unknown, comparison: Comparison): string {
  const failed = comparison.status === 'fallido';
  if (isFrequencyList(expected) && isFrequencyList(actual))
    return frequencyTable(expected, actual, failed);
  if (
    expected &&
    actual &&
    typeof expected === 'object' &&
    typeof actual === 'object' &&
    'frequencies' in expected &&
    'frequencies' in actual &&
    isFrequencyList(expected.frequencies) &&
    isFrequencyList(actual.frequencies)
  ) {
    const { frequencies: wanted, ...wantedCounts } = expected;
    const { frequencies: observed, ...observedCounts } = actual;
    return (
      fieldTable(wantedCounts, observedCounts, failed, comparison.criteria) +
      frequencyTable(wanted, observed, failed)
    );
  }
  return fieldTable(expected, actual, failed, comparison.criteria);
}

function inputHtml(input: unknown): string {
  return (
    '<table><thead><tr><th>Dato de entrada</th><th>Valor original</th><th>Representación visible</th></tr></thead><tbody>' +
    [...fields(input)]
      .map(
        ([field, value]) =>
          '<tr><th>' +
          escapeHtml(field) +
          '</th><td>' +
          valueHtml(value) +
          '</td><td>' +
          (typeof value === 'string' ? valueHtml(visibleText(value)) : valueHtml(value)) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table><p>Convenciones: ␠ = espacio; \\t = tabulación; \\r = retorno de carro; \\n = salto de línea; ∅ = texto vacío. El texto original no se modifica.</p>'
  );
}

/** Presenta los resultados registrados; no vuelve a ejecutar las comprobaciones. */
export function renderCase(
  title: string,
  area: string,
  comparisons: Comparison[],
  context: ExecutionContext = {},
): string {
  const failed = comparisons.filter((comparison) => comparison.status === 'fallido');
  const executionFailed =
    typeof context['Estado de ejecución'] === 'string' &&
    context['Estado de ejecución'] !== 'passed';
  const conclusion = !comparisons.length
    ? 'El caso terminó antes de obtener resultados. Revise el error de preparación.'
    : failed.length
      ? 'No cumple: fallaron ' +
        failed
          .map((comparison) => comparison.label + ' — ' + differenceConclusion(comparison))
          .join('; ') +
        '. Consulte las diferencias y el error original.'
      : executionFailed
        ? 'Las comprobaciones registradas aprobaron. La ejecución tuvo un fallo adicional; revise el error del runner.'
        : comparisons.length === 1
          ? 'La comprobación del caso aprobó.'
          : 'Aprobaron las ' + comparisons.length + ' comprobaciones del caso.';
  return (
    '<h2 class="case-heading">' +
    escapeHtml(title) +
    '</h2><p>Área: ' +
    escapeHtml(area) +
    '</p><h3>Conclusión del caso</h3><p>' +
    escapeHtml(conclusion) +
    '</p><h3>Contexto de ejecución</h3><table><thead><tr><th>Dato</th><th>Valor</th></tr></thead><tbody>' +
    Object.entries(context)
      .map(
        ([field, value]) =>
          '<tr><th>' +
          escapeHtml(field) +
          '</th><td>' +
          valueHtml(
            field === 'Estado de ejecución'
              ? ({
                  passed: 'Aprobado',
                  failed: 'Fallido',
                  timedOut: 'Tiempo agotado',
                  skipped: 'Omitido',
                  interrupted: 'Interrumpido',
                }[String(value)] ?? value)
              : value,
          ) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table><p>El resumen de la ejecución está en la cabecera. Los informes exploratorios y las pruebas del arnés se consultan por separado.</p><p><a href="entregables.html" target="_blank" rel="noopener">Informes y evidencias</a> (incluidos en el paquete).</p>' +
    comparisons
      .map(
        (comparison) =>
          '<h3>' +
          escapeHtml(comparison.label) +
          '</h3><p><strong>Resultado:</strong> ' +
          (comparison.status === 'aprobado'
            ? 'Aprobado.'
            : 'Fallido: ' + escapeHtml(differenceConclusion(comparison))) +
          '</p><h4>Entrada</h4>' +
          inputHtml(comparison.input) +
          comparisonTable(comparison.expected, comparison.actual, comparison) +
          (comparison.error
            ? '<h4>Error original</h4><pre>' + escapeHtml(comparison.error) + '</pre>'
            : ''),
      )
      .join('')
  );
}
