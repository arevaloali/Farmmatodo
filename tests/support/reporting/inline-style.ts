import { escapeHtml } from './render-case.js';

/** Allure elimina <style> de las descripciones; los estilos en línea sí se conservan. */
export function inlineReportStyles(html: string, css: string): string {
  const token = (name: string, fallback: string): string =>
    new RegExp('--' + name + ':\\s*([^;]+);').exec(css)?.[1].trim() ?? fallback;
  const navy = token('navy', '#001e62');
  const blue = token('blue', '#418fde');
  const pale = token('pale', '#e4f2ff');
  const page = token('page', '#f8f8f8');
  const font = 'Helvetica, Arial, sans-serif';
  const text = 'font-family:' + font + ';font-size:15px;line-height:1.55;color:#212529;';
  const styles: Record<string, string> = {
    h2:
      'font-family:' +
      font +
      ';font-size:24px;font-weight:600;line-height:1.3;color:white;background:' +
      navy +
      ';padding:20px 24px;border-bottom:4px solid ' +
      blue +
      ';margin:0 0 24px;',
    h3:
      'font-family:' +
      font +
      ';font-size:18px;font-weight:600;color:' +
      navy +
      ';border-left:4px solid ' +
      blue +
      ';padding-left:12px;margin:24px 0 12px;',
    h4:
      'font-family:' +
      font +
      ';font-size:15px;font-weight:600;color:' +
      navy +
      ';margin:18px 0 8px;',
    p: text + 'margin:10px 0 16px;',
    table:
      text +
      'font-size:14px;width:100%;border-collapse:collapse;background:white;margin:12px 0 24px;',
    thead: 'background:' + pale + ';color:' + navy + ';',
    tr: 'background:transparent;',
    th:
      text +
      'font-size:14px;font-weight:600;padding:10px 13px;border-bottom:1px solid #dce2eb;text-align:left;vertical-align:top;background:transparent;',
    td:
      text +
      'font-size:14px;padding:10px 13px;border-bottom:1px solid #dce2eb;text-align:left;vertical-align:top;background:transparent;',
    pre: 'font-family:ui-monospace,Consolas,monospace;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;',
    a: 'font-family:' + font + ';color:' + navy + ';text-decoration:underline;',
  };
  const styled = html.replace(
    /<(h2|h3|h4|p|table|thead|tr|th|td|pre|a)(\s[^>]*?)?>/g,
    (_, tag: string, attributes = '') => {
      const style = escapeHtml(styles[tag] ?? '');
      const updated = /style="([^"]*)"/.test(attributes)
        ? attributes.replace(
            /style="([^"]*)"/,
            (_: string, previous: string) => 'style="' + style + ';' + previous + '"',
          )
        : attributes + ' style="' + style + '"';
      return '<' + tag + updated + '>';
    },
  );
  return (
    '<div class="report-document" style="' +
    text +
    'background:' +
    page +
    ';padding:20px;max-width:1120px;box-sizing:border-box;">' +
    styled +
    '</div>'
  );
}
