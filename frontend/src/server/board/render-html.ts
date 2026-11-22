import katex from 'katex';
import { escapeText } from 'entities';
import { transformBoardMath } from '../../lib/board-math-html.ts';
import { boardKatexOptions } from '../../lib/board-math.ts';
import { sanitizePostHtml } from './html.ts';

export function renderPostHtml(html: string): string {
  return transformBoardMath(sanitizePostHtml(html), ({ latex, display }) => {
    try {
      return katex.renderToString(latex, { ...boardKatexOptions, displayMode: display });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return escapeText(latex);
    }
  });
}
