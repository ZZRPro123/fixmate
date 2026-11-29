'use strict';

const { proseLines, MARKDOWN_FILE } = require('../markdown');

const ATX = /^ {0,3}(#{1,6})(?:[ \t]|$)/;
const SETEXT_1 = /^ {0,3}=+[ \t]*$/;
const SETEXT_2 = /^ {0,3}-+[ \t]*$/;
const NOT_PARAGRAPH = /^\s*$|^ {0,3}(?:#|>|[-*+][ \t]|\d+[.)][ \t]|\||<)/;

// Yields { line, level } for every heading, ATX ("## Title") or setext
// ("Title" underlined with === or ---).
function headings(text) {
  const out = [];
  const lines = proseLines(text);
  lines.forEach((cur, k) => {
    const atx = ATX.exec(cur.content);
    if (atx) {
      out.push({ line: cur.line, level: atx[1].length });
      return;
    }
    const prev = lines[k - 1];
    if (!prev || prev.line !== cur.line - 1 || NOT_PARAGRAPH.test(prev.content)) return;
    if (SETEXT_1.test(cur.content)) out.push({ line: prev.line, level: 1 });
    else if (SETEXT_2.test(cur.content)) out.push({ line: prev.line, level: 2 });
  });
  return out;
}

module.exports = {
  id: 'markdown-heading-increment',
  description: 'Require Markdown heading levels to go down one level at a time.',
  defaultSeverity: 'warn',

  appliesTo: (file) => MARKDOWN_FILE.test(file),

  check(ctx) {
    const issues = [];
    let previous = 0;
    for (const { line, level } of headings(ctx.text)) {
      if (previous && level > previous + 1) {
        issues.push({ line, column: 1, message: `Heading level jumps from h${previous} to h${level}; use h${previous + 1}.` });
      }
      previous = level;
    }
    return issues;
  },

  headings,
};
