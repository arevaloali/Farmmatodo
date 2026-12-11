const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export function htmlEvidence(result) {
  return [...(result.attachments ?? []), ...(result.steps ?? []).flatMap(htmlEvidence)].filter(
    (attachment) => attachment.type === 'text/html',
  );
}

/** Relaciona requisitos con resultados reales; no deduce aprobaciones por el total de casos. */
export function requirementsTable(results) {
  const rows = [
    [
      '1.1',
      'Palabras y caracteres, con configuración predeterminada',
      'Los contadores coinciden con las entradas de cada escenario; el contexto web es nuevo y no cambia las opciones.',
      Array.from({ length: 12 }, (_, i) => 'WC-' + String(i + 1).padStart(2, '0')),
    ],
    [
      '1.2',
      'Tres palabras más frecuentes y sus repeticiones',
      'El orden, las palabras y las repeticiones coinciden por posición.',
      ['WC-02', 'WC-03', 'WC-04', 'WC-05', 'WC-12'],
    ],
    [
      '1.3',
      'Resumen de ejecutados, aprobados, fallidos y errores',
      'Los resultados nativos concuerdan con Allure; los errores y adjuntos se conservan.',
      null,
      '<a href="index.html">Allure</a> · <a href="../results.json">Resultados nativos</a> · <a href="../allure-audit.json">Auditoría</a>',
      'Disponible para revisión',
    ],
    [
      '1.4',
      'Supuestos e instrucciones de ejecución',
      'La entrega indica requisitos, comandos, configuración y supuestos.',
      null,
      '<a href="instrucciones.html">Instrucciones</a> · <a href="convenciones.html">Convenciones</a>',
      'Documentado',
    ],
    [
      '2',
      'Reporte de un defecto u oportunidad de mejora en WordCounter',
      'Incluye condiciones, pasos, observado, esperado y propuesta verificable.',
      null,
      '<a href="entregables.html#wc-exp-01">WC-EXP-01</a> · <a href="evidence/wordcounter-editor.json">Inspección del editor</a>',
      'Documentado; corrección no ejecutada',
    ],
    [
      '3',
      'Tres problemas UX, reproducción y vista utilizada',
      'Tres hallazgos identifican la vista desktop, su reproducción y evidencia.',
      null,
      '<a href="entregables.html#ux-01">UX-01</a> · <a href="entregables.html#ux-02">UX-02</a> · <a href="entregables.html#ux-03">UX-03</a> · <a href="evidence/controls-dom.json">Controles observados</a>',
      'Documentado; correcciones no ejecutadas',
    ],
    [
      '4.1',
      'Leer un archivo y contar palabras, caracteres y frecuencias',
      'El ejemplo produce 14 palabras y 99 caracteres; incluye espacios y excluye CR/LF.',
      ['WF-01', 'WF-02', 'WF-05', 'WF-07'],
    ],
    [
      '4.2',
      'Histograma descendente y desempate alfabético',
      'La salida coincide con el ejemplo y los empates siguen el orden alfabético definido.',
      ['WF-01', 'WF-04', 'WF-07'],
    ],
    [
      '4.3',
      'Complejidad computacional',
      'Explica recorrido, ordenación y memoria, considerando la comparación de palabras.',
      null,
      '<a href="instrucciones.html">Contrato y complejidad del algoritmo</a>',
      'Documentado',
    ],
    [
      '1 y 4',
      'Repositorio GitHub y enlace compartido',
      'Consultar el proyecto publicado y el resultado del workflow en Actions.',
      null,
      '<a href="https://github.com/arevaloali/Farmmatodo">Repositorio de entrega</a> · <a href="https://github.com/arevaloali/Farmmatodo/actions">Actions</a>',
      'Repositorio de entrega; validación remota: consultar Actions',
    ],
  ];
  return (
    '<table><thead><tr><th>Punto del PDF</th><th>Requisito</th><th>Criterio de aceptación</th><th>Evidencia</th><th>Estado</th></tr></thead><tbody>' +
    rows
      .map(([id, title, criterion, ids, links, state]) => {
        if (ids) {
          const matches = ids.map((id) => ({
            id,
            results: results.filter((r) => r.name.startsWith(id + ' —')),
          }));
          state = matches.every(
            (m) =>
              m.results.length > 0 &&
              m.results.every(
                (r) =>
                  r.status === 'passed' &&
                  htmlEvidence(r).some(
                    (a) => a.type === 'text/html' && /^[a-zA-Z0-9._-]+$/.test(a.source),
                  ),
              ),
          )
            ? 'Verificado en esta ejecución'
            : 'No verificado: revisar casos ausentes, adjuntos o estados';
          links = matches
            .map((m) =>
              m.results.length
                ? m.results
                    .map((r) => {
                      const attachment = htmlEvidence(r).find((a) => a.type === 'text/html');
                      if (!attachment || !/^[a-zA-Z0-9._-]+$/.test(attachment.source))
                        return escape(m.id) + ' (sin evidencia HTML)';
                      return (
                        '<a href="' +
                        encodeURIComponent(attachment.source) +
                        '">' +
                        escape(m.id) +
                        '</a> (' +
                        escape(
                          r.status === 'passed'
                            ? 'aprobado'
                            : r.status === 'failed'
                              ? 'fallido'
                              : r.status === 'broken'
                                ? 'error de ejecución'
                                : r.status === 'skipped'
                                  ? 'omitido'
                                  : r.status,
                        ) +
                        ')'
                      );
                    })
                    .join(' · ')
                : escape(m.id) + ' (ausente)',
            )
            .join(' · ');
        }
        return (
          '<tr><td>' +
          escape(id) +
          '</td><th>' +
          escape(title) +
          '</th><td>' +
          escape(criterion) +
          '</td><td>' +
          links +
          '</td><td>' +
          escape(state) +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table>'
  );
}
