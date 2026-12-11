import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { packageExploratoryEvidence } from './lib/exploratory-evidence.mjs';

import { requirementsTable, htmlEvidence } from './lib/requirements-report.mjs';

const runDirectory = resolve(process.argv[2]);
const outputDirectory = resolve(runDirectory, 'allure-report');
const brand =
  '<header class="report-brand"><img src="farmatodo-logo.svg" alt="Farmatodo" width="180" height="35"><p>Prueba técnica QA · Alix Arevalo<br>Documento de evaluación, no es un informe oficial de Farmatodo.</p></header>';
const navigation =
  '<nav aria-label="Informes"><a href="index.html">Resultados Allure</a> · <a href="../terminal.log">Trazas de terminal</a> · <a href="requisitos.html">Matriz de requisitos</a> · <a href="entregables.html">Hallazgos y evidencias</a> · <a href="revision.html">Revisión técnica</a></nav>';
copyFileSync('docs/enunciado.pdf', resolve(outputDirectory, 'enunciado.pdf'));
const reportStyle = readFileSync('assets/report.css', 'utf8');
const summary = JSON.parse(readFileSync(resolve(runDirectory, 'summary.json'), 'utf8'));
const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  );
const controlsOnly = summary.scenarios.every((scenario) => scenario.project === 'control');
const documents = ['docs/hallazgo-wordcounter.md', 'docs/revision-ux-farmatodo.md'];
function documentHtml(path) {
  return readFileSync(path, 'utf8')
    .split(/\n\n+/)
    .map((block) => {
      if (block.startsWith('```') && block.trimEnd().endsWith('```'))
        return (
          '<pre><code>' +
          escape(block.replace(/^```[^\n]*\n/, '').replace(/\n```\s*$/, '')) +
          '</code></pre>'
        );
      const heading = /^(#{1,3})\s+([^\n]+)$/.exec(block);
      const markup = escape(block).replace(
        /\[([^\]]+)\]\(((?:evidence\/|#)[^)]+)\)/g,
        (_, label, href) => '<a href="' + href + '">' + label + '</a>',
      );
      const inline = markup.replace(new RegExp('`([^`]+)`', 'g'), '<code>$1</code>');
      const lines = inline.split('\n');
      if (lines.every((line) => /^-\s/.test(line)))
        return (
          '<ul>' +
          lines.map((line) => '<li>' + line.replace(/^-\s/, '') + '</li>').join('') +
          '</ul>'
        );
      if (lines.length > 1 && lines.every((line) => /^\d+\.\s/.test(line)))
        return (
          '<ol>' +
          lines.map((line) => '<li>' + line.replace(/^\d+\.\s/, '') + '</li>').join('') +
          '</ol>'
        );
      if (lines.length > 1 && lines[0].startsWith('|') && /^\|[-| :]+\|$/.test(lines[1])) {
        const cells = (line) =>
          line
            .split('|')
            .slice(1, -1)
            .map((cell) => cell.trim());
        return (
          '<table><thead><tr>' +
          cells(lines[0])
            .map((cell) => '<th>' + cell + '</th>')
            .join('') +
          '</tr></thead><tbody>' +
          lines
            .slice(2)
            .map(
              (line) =>
                '<tr>' +
                cells(line)
                  .map((cell) => '<td>' + cell + '</td>')
                  .join('') +
                '</tr>',
            )
            .join('') +
          '</tbody></table>'
        );
      }
      return heading
        ? '<h' +
            (heading[1].length + 1) +
            ' id="' +
            escape(
              /^(WC-EXP-01|UX-0[1-3])/.exec(heading[2])?.[1].toLowerCase() ??
                heading[2].toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            ) +
            '">' +
            escape(heading[2]) +
            '</h' +
            (heading[1].length + 1) +
            '>'
        : '<p>' + inline.replace(/\n/g, '<br>') + '</p>';
    })
    .join('');
}
function page(title, content) {
  return (
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escape(title) +
    '</title><style>' +
    reportStyle +
    '</style><body>' +
    brand +
    navigation +
    '<h1>' +
    escape(title) +
    '</h1>' +
    content +
    '</body></html>'
  );
}
writeFileSync(
  resolve(outputDirectory, 'instrucciones.html'),
  page('Instrucciones y contrato del algoritmo', documentHtml('README.md')),
);
writeFileSync(
  resolve(outputDirectory, 'convenciones.html'),
  page('Convenciones y supuestos', documentHtml('docs/conventions.md')),
);
const resultDirectory = resolve(runDirectory, 'allure-results');
const results = readdirSync(resultDirectory)
  .filter((name) => name.endsWith('-result.json'))
  .map((name) => JSON.parse(readFileSync(resolve(resultDirectory, name), 'utf8')));
for (const result of results)
  for (const attachment of htmlEvidence(result)) {
    if (!/^[a-zA-Z0-9._-]+$/.test(attachment.source)) throw new Error('Ruta de evidencia inválida');
    copyFileSync(
      resolve(resultDirectory, attachment.source),
      resolve(outputDirectory, attachment.source),
    );
  }
writeFileSync(
  resolve(outputDirectory, 'requisitos.html'),
  page(
    'Matriz de requisitos y evidencias',
    '<p>Fuente: <a href="enunciado.pdf">prueba QA Farmatodo v2</a>, páginas 1 y 2. Esta matriz corresponde a la ejecución ' +
      escape(runDirectory.split('/').pop()) +
      '. Los enlaces de casos abren su evidencia HTML con entrada, esperado y obtenido.</p><p>Verificado indica ejecución aprobada; documentado indica un entregable disponible. Los criterios de corrección UX son propuestas para una validación futura, no resultados ejecutados.</p>' +
      (controlsOnly
        ? '<p>Este reporte contiene controles deliberados del arnés, no verifica los requisitos funcionales del PDF.</p>'
        : requirementsTable(results)),
  ),
);
let content =
  '<p>Estos casos provocan errores para comprobar el arnés. No forman parte de la suite funcional.</p>';
if (!controlsOnly) {
  const manifest = packageExploratoryEvidence(process.cwd(), outputDirectory, documents);
  content =
    '<p>El paquete incluye las capturas, registros DOM de las exploraciones. Cada informe conserva su fecha de observación.</p>' +
    '<p>Las capturas y registros conservan su fecha de observación. Las trazas de nuevas ejecuciones fallidas se conservan como artefactos de CI.</p>' +
    '<details><summary>Integridad de las ' +
    manifest.length +
    ' evidencias incluidas</summary><p><a href="evidence-manifest.json">Manifiesto SHA-256</a></p><ul>' +
    manifest
      .map(
        (item) =>
          '<li><a href="' +
          item.path +
          '">' +
          escape(item.path) +
          '</a> (' +
          item.bytes +
          ' bytes)</li>',
      )
      .join('') +
    '</ul></details>' +
    documents.map(documentHtml).join('');
}
const html =
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Informes exploratorios — Prueba QA</title><style>' +
  reportStyle +
  '</style>' +
  '<body>' +
  brand +
  navigation +
  '<h1>Informes exploratorios</h1><p>Prueba técnica QA · Alix Arevalo</p><p>La ejecución funcional contiene ' +
  summary.scenarios.length +
  ' casos. Los informes siguientes se revisan por separado.</p>' +
  (existsSync(resolve(runDirectory, 'controles-offline/allure-report/index.html'))
    ? '<p><a href="../controles-offline/allure-report/index.html">Ver ejemplo de error y diferencias</a>. El ejemplo usa fallos deliberados.</p>'
    : '') +
  content +
  '<p><a href="revision.html">Metodología y revisiones</a></p></body></html>';
writeFileSync(resolve(outputDirectory, 'entregables.html'), html);
writeFileSync(resolve(outputDirectory, 'report.css'), reportStyle);
writeFileSync(
  resolve(outputDirectory, 'farmatodo-logo.svg'),
  readFileSync('assets/farmatodo-logo.svg'),
);
writeFileSync(
  resolve(outputDirectory, 'revision.html'),
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revisión técnica</title><style>' +
    reportStyle +
    '</style><body>' +
    brand +
    navigation +
    documentHtml('docs/alcance.md') +
    '</body></html>',
);

writeFileSync(
  resolve(runDirectory, 'LEEME.html'),
  page(
    controlsOnly ? 'Controles deliberados del arnés' : 'Entrega de la prueba QA',
    '<p>Ejecución: ' +
      escape(runDirectory.split('/').pop()) +
      '.</p><p>Casos registrados: ' +
      summary.scenarios.length +
      '. Aprobados: ' +
      summary.scenarios.filter((s) => s.status === 'expected').length +
      '. Fallidos o con error: ' +
      summary.scenarios.filter((s) => s.status === 'unexpected').length +
      '. Omitidos: ' +
      summary.scenarios.filter((s) => s.status === 'skipped').length +
      '.</p><p><a href="requisitos.html">Revisar la matriz de requisitos y sus evidencias</a></p><p><a href="entregables.html">Revisar los hallazgos y sus criterios de aceptación</a></p>' +
      (!controlsOnly &&
      existsSync(resolve(runDirectory, 'controles-offline/allure-report/index.html'))
        ? '<p><a href="../controles-offline/allure-report/index.html">Controles deliberados de fallo del arnés</a> (separados de la suite funcional).</p>'
        : ''),
  ).replace('<title>', '<base href="allure-report/"><title>'),
);
