'use strict';

const { splitLines } = require('./text');

const MAX_CELLS = 4e6;

// Line-level edit script between two lists of strings, as a list of
// [op, text] pairs where op is " ", "-" or "+". Common prefix and suffix are
// trimmed first, so the quadratic LCS step only sees the changed region; if
// that region is still huge it is shown as a plain replacement.
function editScript(a, b) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);

  const ops = a.slice(0, start).map((l) => [' ', l]);
  if ((midA.length + 1) * (midB.length + 1) > MAX_CELLS) {
    ops.push(...midA.map((l) => ['-', l]), ...midB.map((l) => ['+', l]));
  } else {
    const n = midA.length;
    const m = midB.length;
    const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        lcs[i][j] = midA[i] === midB[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        ops.push([' ', midA[i++]]);
        j++;
      } else if (j < m && (i === n || lcs[i][j + 1] > lcs[i + 1][j])) {
        ops.push(['+', midB[j++]]);
      } else {
        ops.push(['-', midA[i++]]);
      }
    }
  }
  ops.push(...a.slice(endA).map((l) => [' ', l]));
  return ops;
}

// Lines keep their own ending so that line-ending changes show up in the
// diff; the final empty pseudo-line from splitLines is dropped.
function toLines(text) {
  const lines = splitLines(text).map((l) => l.content + l.eol);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function render(op, line) {
  let body = line;
  let note = '';
  if (body.endsWith('\r\n')) body = `${body.slice(0, -2)}␍`;
  else if (body.endsWith('\n')) body = body.slice(0, -1);
  else if (body.endsWith('\r')) body = `${body.slice(0, -1)}␍`;
  else note = '\n\\ No newline at end of file';
  return `${op}${body}${note}`;
}

// A unified diff of `before` and `after` for one file, or "" if they are
// equal. Carriage returns are shown as "␍" so line-ending changes are visible.
function unifiedDiff(before, after, file, context = 3) {
  if (before === after) return '';
  const ops = editScript(toLines(before), toLines(after));
  const changed = ops.map((o, i) => (o[0] !== ' ' ? i : -1)).filter((i) => i >= 0);

  const hunks = [];
  for (const idx of changed) {
    const last = hunks[hunks.length - 1];
    if (last && idx - last.end <= context * 2) last.end = idx;
    else hunks.push({ start: idx, end: idx });
  }

  const out = [`--- a/${file}`, `+++ b/${file}`];
  for (const hunk of hunks) {
    const from = Math.max(0, hunk.start - context);
    const to = Math.min(ops.length - 1, hunk.end + context);
    let oldLine = 1;
    let newLine = 1;
    for (let i = 0; i < from; i++) {
      if (ops[i][0] !== '+') oldLine++;
      if (ops[i][0] !== '-') newLine++;
    }
    const slice = ops.slice(from, to + 1);
    const oldCount = slice.filter((o) => o[0] !== '+').length;
    const newCount = slice.filter((o) => o[0] !== '-').length;
    out.push(`@@ -${oldCount ? oldLine : oldLine - 1},${oldCount} +${newCount ? newLine : newLine - 1},${newCount} @@`);
    for (const [op, line] of slice) out.push(render(op, line));
  }
  return `${out.join('\n')}\n`;
}

module.exports = { unifiedDiff, editScript };
