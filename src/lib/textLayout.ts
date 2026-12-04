// Text layout for images drawn at build time, where no browser does bidi or line breaking for us.
import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

/** Reorders one line into the order its characters are drawn left to right. */
export function toVisualOrder(line: string, base: 'rtl' | 'ltr' = /[֐-׿]/.test(line) ? 'rtl' : 'ltr'): string {
  return bidi.getReorderedString(line, bidi.getEmbeddingLevels(line, base));
}

/** Greedy word wrap. A lone dash stays with the word before it. */
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const words = text.trim().replace(/\s+([-–—])(?=\s)/g, '\u0000$1').split(/\s+/)
    .map((w) => w.replaceAll('\u0000', ' '));
  const lines: string[] = [];
  for (const word of words) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= maxWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
