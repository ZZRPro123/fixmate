'use strict';

const { splitLines, joinLines } = require('../text');

const isBlank = (line) => line.content.trim() === '';

function maxOption(ctx) {
  const { max } = ctx.options;
  if (!Number.isInteger(max) || max < 0) {
    throw new Error(`no-multiple-blank-lines: max must be a whole number, got ${JSON.stringify(max)}`);
  }
  return max;
}

// Runs of blank lines before the last non-blank line. Blank lines at the end
// of the file are left to the final-newline rule.
function blankRuns(lines) {
  let last = lines.length - 1;
  while (last >= 0 && isBlank(lines[last])) last--;
  const runs = [];
  let start = -1;
  for (let i = 0; i <= last; i++) {
    if (isBlank(lines[i])) {
      if (start === -1) start = i;
    } else if (start !== -1) {
      runs.push({ start, length: i - start });
      start = -1;
    }
  }
  return runs;
}

module.exports = {
  id: 'no-multiple-blank-lines',
  description: 'Disallow long runs of consecutive blank lines.',
  defaultSeverity: 'warn',
  defaultOptions: { max: 2 },

  check(ctx) {
    const max = maxOption(ctx);
    return blankRuns(splitLines(ctx.text))
      .filter((run) => run.length > max)
      .map((run) => ({
        line: run.start + max + 1,
        column: 1,
        message: `${run.length} consecutive blank lines (at most ${max} allowed).`,
      }));
  },

  fix(ctx) {
    const max = maxOption(ctx);
    const lines = splitLines(ctx.text);
    const drop = new Set();
    for (const run of blankRuns(lines)) {
      for (let i = run.start + max; i < run.start + run.length; i++) drop.add(i);
    }
    return joinLines(lines.filter((_, i) => !drop.has(i)));
  },
};
