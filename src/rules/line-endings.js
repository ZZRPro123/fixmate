'use strict';

const { splitLines, joinLines } = require('../text');

const NAMES = { '\n': 'LF', '\r\n': 'CRLF', '\r': 'CR' };
const STYLES = { lf: '\n', crlf: '\r\n' };
const WINDOWS_SCRIPT = /\.(bat|cmd)$/i;

function expectedEol(ctx, lines) {
  const { style, windowsScriptsUseCrlf } = ctx.options;
  if (!['lf', 'crlf', 'consistent'].includes(style)) {
    throw new Error(`line-endings: style must be "lf", "crlf" or "consistent", got ${JSON.stringify(style)}`);
  }
  if (style === 'consistent') {
    const first = lines.find((l) => l.eol);
    return first ? first.eol : null;
  }
  // cmd.exe can misread batch files with LF endings (labels and GOTO break).
  if (windowsScriptsUseCrlf && WINDOWS_SCRIPT.test(ctx.path)) return '\r\n';
  return STYLES[style];
}

module.exports = {
  id: 'line-endings',
  description: 'Require one line ending style (LF by default) throughout a file.',
  defaultSeverity: 'error',
  defaultOptions: { style: 'lf', windowsScriptsUseCrlf: true },

  check(ctx) {
    const lines = splitLines(ctx.text);
    const expected = expectedEol(ctx, lines);
    if (!expected) return [];
    const counts = {};
    let firstLine = 0;
    lines.forEach((line, i) => {
      if (!line.eol || line.eol === expected) return;
      counts[line.eol] = (counts[line.eol] || 0) + 1;
      if (!firstLine) firstLine = i + 1;
    });
    if (!firstLine) return [];
    const found = Object.entries(counts)
      .map(([eol, n]) => `${n} ${n === 1 ? 'line uses' : 'lines use'} ${NAMES[eol]}`)
      .join(', ');
    return [{ line: firstLine, column: lines[firstLine - 1].content.length + 1, message: `Expected ${NAMES[expected]} line endings; ${found}.` }];
  },

  fix(ctx) {
    const lines = splitLines(ctx.text);
    const expected = expectedEol(ctx, lines);
    if (!expected) return ctx.text;
    return joinLines(lines.map((l) => (l.eol ? { ...l, eol: expected } : l)));
  },
};
