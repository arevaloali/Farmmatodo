export interface WordFrequency {
  word: string;
  count: number;
}

export interface TextStatistics {
  words: number;
  characters: number;
  frequencies: WordFrequency[];
}

/**
 * Las palabras se normalizan a NFC y minúsculas, conservando las tildes.
 * Letras y números Unicode forman palabras; signos y espacios las separan.
 * Los caracteres se cuentan sobre el texto original, excluyendo solo CR y LF.
 * Se cuentan puntos de código, no grafemas: una tilde descompuesta o un emoji
 * compuesto puede ocupar más de un carácter.
 */
export function countWords(text: string): TextStatistics {
  let characters = 0;
  for (const character of text) {
    if (character !== '\r' && character !== '\n') characters++;
  }

  const wordCounts = new Map<string, number>();
  let words = 0;
  const normalizedText = text.normalize('NFC').toLocaleLowerCase('es').normalize('NFC');
  for (const match of normalizedText.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu)) {
    const word = match[0];
    wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
    words++;
  }

  const spanishCollator = new Intl.Collator('es', { sensitivity: 'variant', numeric: false });
  const frequencies = Array.from(wordCounts, ([word, count]) => ({ word, count }));
  frequencies.sort(
    (first, second) =>
      second.count - first.count ||
      spanishCollator.compare(first.word, second.word) ||
      (first.word < second.word ? -1 : first.word > second.word ? 1 : 0),
  );
  return { words, characters, frequencies };
}
