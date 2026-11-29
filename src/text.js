'use strict';

// Splits text into lines, keeping each line's own line ending so that files
// can be rewritten without changing endings that a rule did not touch.
// The result always has at least one entry; text ending in a newline ends
// with an empty final entry whose `eol` is "".
function splitLines(text) {
  const lines = [];
  let start = 0;
  for (;;) {
    let end = start;
    while (end < text.length && text[end] !== '\n' && text[end] !== '\r') end++;
    let eol = '';
    if (end < text.length) eol = text[end] === '\r' && text[end + 1] === '\n' ? '\r\n' : text[end];
    lines.push({ content: text.slice(start, end), eol });
    if (!eol) break;
    start = end + eol.length;
  }
  return lines;
}

function joinLines(lines) {
  return lines.map((l) => l.content + l.eol).join('');
}

// 1-based line and column of a character offset.
function positionAt(text, index) {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < index && i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n' || (ch === '\r' && text[i + 1] !== '\n')) {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, column: index - lineStart + 1 };
}

// The most common line ending in the text, or "\n" if it has none.
function detectEol(text) {
  const counts = { '\n': 0, '\r\n': 0, '\r': 0 };
  for (const { eol } of splitLines(text)) if (eol) counts[eol]++;
  let best = '\n';
  for (const eol of ['\r\n', '\r']) if (counts[eol] > counts[best]) best = eol;
  return best;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

module.exports = { splitLines, joinLines, positionAt, detectEol, plural };
