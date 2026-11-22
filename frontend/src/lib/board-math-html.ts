import { escapeAttribute, escapeText } from 'entities';
import { DomUtils, ElementType, parseDocument } from 'htmlparser2';
import { findBoardFormulas, mathMarker, maxRenderedFormulas, type BoardFormula } from './board-math.ts';

type HtmlNode = ReturnType<typeof parseDocument>['children'][number];

function formulaMarkup({ display, latex }: BoardFormula): string {
  const tag = display ? 'div' : 'span';
  const type = display ? 'block-math' : 'inline-math';
  return '<' + tag + ' data-type="' + type + '" data-latex="' + escapeAttribute(latex) + '"></' + tag + '>';
}

export function transformBoardMath(
  html: string,
  renderFormula: (formula: BoardFormula) => string = formulaMarkup,
): string {
  if (!/[$\\]|data-latex/.test(html)) return html;
  const document = parseDocument(html);
  let count = 0;

  function render(formula: BoardFormula, source?: string) {
    count += 1;
    if (count <= maxRenderedFormulas) return renderFormula(formula);
    const delimiter = formula.display ? '$$' : '$';
    return escapeText(source ?? delimiter + formula.latex + delimiter);
  }

  function visit(node: HtmlNode) {
    if ('attribs' in node) {
      if (node.name === 'pre' || node.name === 'code') return;
      const formula = mathMarker(node.name, node.attribs);
      if (formula) {
        replace(node, render(formula));
        return;
      }
      for (const child of [...node.children]) visit(child);
    } else if (node.type === ElementType.Text) {
      let offset = 0;
      const parts: string[] = [];
      for (const formula of findBoardFormulas(node.data)) {
        parts.push(escapeText(node.data.slice(offset, formula.index)), render(formula, formula.source));
        offset = formula.index + formula.source.length;
      }
      if (offset) replace(node, parts.join('') + escapeText(node.data.slice(offset)));
    }
  }

  function replace(node: HtmlNode, markup: string) {
    for (const replacement of [...parseDocument(markup).children]) DomUtils.prepend(node, replacement);
    DomUtils.removeElement(node);
  }

  for (const child of [...document.children]) visit(child);
  return count ? DomUtils.getInnerHTML(document, { encodeEntities: 'utf8' }) : html;
}
