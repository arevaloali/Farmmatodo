import { stripVTControlCharacters } from 'node:util';

export type TraceLevel = 'INICIO' | 'PASO' | 'DATOS' | 'OK' | 'ERROR' | 'AVISO' | 'RESUMEN';
export interface TraceEvent {
  level: TraceLevel;
  scope: string;
  message: string;
  timestamp?: string;
}
const colors: Record<TraceLevel, number> = {
  INICIO: 36,
  PASO: 34,
  DATOS: 90,
  OK: 32,
  ERROR: 31,
  AVISO: 33,
  RESUMEN: 36,
};

export function supportsTraceColor(environment: NodeJS.ProcessEnv, tty = false): boolean {
  if (environment.NO_COLOR || environment.FORCE_COLOR === '0') return false;
  if (environment.FORCE_COLOR !== undefined) return true;
  return tty && environment.TERM !== 'dumb';
}

const clean = (text: string): string =>
  stripVTControlCharacters(text).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');

/** Los datos se serializan aparte del mensaje para hacer visibles espacios y saltos de línea. */
export function traceData(value: unknown, limit = 6000): string {
  try {
    const seen = new WeakSet<object>();
    const serialized =
      JSON.stringify(value, (key, item: unknown) => {
        if (
          /password|passwd|contrase(?:ña|na)|authorization|cookie|secret|token|api[_-]?key/i.test(
            key,
          )
        )
          return '[OCULTO]';
        if (typeof item === 'bigint') return item.toString();
        if (item && typeof item === 'object') {
          if (seen.has(item)) return '[REFERENCIA REPETIDA]';
          seen.add(item);
          if (item instanceof Error) return { name: item.name, message: item.message };
        }
        return item;
      }) ?? 'No disponible';
    return serialized.length > limit
      ? serialized.slice(0, limit) + '… [vista de terminal abreviada; consultar adjunto JSON]'
      : serialized;
  } catch {
    return '[Datos no serializables; consultar diagnóstico del caso]';
  }
}

export function formatTrace(event: TraceEvent, color = false): string {
  const level = '[' + event.level.padEnd(7) + ']';
  const badge = color ? '\u001b[' + colors[event.level] + 'm' + level + '\u001b[0m' : level;
  const prefix =
    (event.timestamp ?? new Date().toISOString()) +
    ' ' +
    badge +
    ' [' +
    clean(event.scope).replace(/[\r\n]/g, ' ') +
    '] ';
  return (
    clean(event.message)
      .split(/\r?\n/)
      .map((line) => prefix + line)
      .join('\n') + '\n'
  );
}

export class TerminalTrace {
  constructor(private readonly scope: string) {}

  write(level: TraceLevel, message: string): void {
    process.stdout.write(
      formatTrace(
        { level, scope: this.scope, message },
        supportsTraceColor(process.env, Boolean(process.stdout.isTTY)),
      ),
    );
  }

  data(label: string, value: unknown): void {
    this.write('DATOS', label + ': ' + traceData(value));
  }
}
