'use strict';

const { splitLines, joinLines } = require('../text');

const TRAILING = /[ \t\f\v]+$/;
const MARKDOWN = /\.(md|markdown|mdx)$/i;

// In Markdown, exactly two trailing spaces after text is a hard line break.
function isHardBreak(ctx, content, match) {
  return ctx.options.allowMarkdownHardBreaks && MARKDOWN.test(ctx.path) && match[0] === '  ' && content.trim() !== '';
}

module.exports = {
  id: 'trailing-whitespace',
  description: 'Disallow spaces and tabs at the end of lines.',
  defaultSeverity: 'error',
  defaultOptions: { allowMarkdownHardBreaks: true },

  check(ctx) {
    const issues = [];
    splitLines(ctx.text).forEach((line, i) => {
      const match = TRAILING.exec(line.content);
      if (!match || isHardBreak(ctx, line.content, match)) return;
      issues.push({ line: i + 1, column: match.index + 1, message: 'Trailing whitespace.' });
    });
    return issues;
  },

  fix(ctx) {
    const lines = splitLines(ctx.text).map((line) => {
      const match = TRAILING.exec(line.content);
      if (!match || isHardBreak(ctx, line.content, match)) return line;
      return { ...line, content: line.content.slice(0, match.index) };
    });
    return joinLines(lines);
  },
};
