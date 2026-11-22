import type { KatexOptions } from 'katex';

export const maxLatexLength = 2000;
export const maxRenderedFormulas = 100;
export const boardKatexOptions = {
  trust: false,
  throwOnError: false,
  strict: 'ignore',
  maxExpand: 200,
  maxSize: 24,
} satisfies KatexOptions;

export type BoardFormula = { readonly latex: string; readonly display: boolean };

export function cleanLatex(value: string | undefined): string | undefined {
  const latex = value?.trim();
  return latex && latex.length <= maxLatexLength ? latex : undefined;
}

export function mathMarker(tag: string, attributes: Record<string, string>): BoardFormula | undefined {
  const type = attributes['data-type'];
  const display = tag === 'div' && type === 'block-math';
  if (!display && !(tag === 'span' && type === 'inline-math')) return;
  const latex = cleanLatex(attributes['data-latex']);
  return latex ? { latex, display } : undefined;
}

const mathDelimiters = new RegExp([
  String.raw`(?<![\\$])\$\$((?:\\[\s\S]|[^\\$]){1,${maxLatexLength}})\$\$(?!\$)`,
  String.raw`(?<!\\)\\\[((?:\\(?![[\]])[\s\S]|[^\\]){1,${maxLatexLength}})\\\]`,
  String.raw`(?<![\\$])\$(?![\s$])((?:\\[^\r\n]|[^\\\r\n$]){1,${maxLatexLength}})\$(?![\d$])`,
  String.raw`(?<!\\)\\\(((?:\\(?![()])[^\r\n]|[^\\\r\n]){1,${maxLatexLength}})\\\)`,
].join('|'), 'g');

export function* findBoardFormulas(text: string) {
  for (const match of text.matchAll(mathDelimiters)) {
    const [source, displayDollar, displayBracket, inlineDollar, inlineBracket] = match;
    const latex = cleanLatex(displayDollar ?? displayBracket ?? inlineDollar ?? inlineBracket);
    if (!latex) continue;
    yield { source, latex, index: match.index, display: displayDollar !== undefined || displayBracket !== undefined };
  }
}
