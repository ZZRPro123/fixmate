'use strict';

const { splitLines } = require('../text');

const START = /^<{7}(?:\s|$)/;
const BASE = /^\|{7}(?:\s|$)/;
const MIDDLE = /^={7}\s*$/;
const END = /^>{7}(?:\s|$)/;

module.exports = {
  id: 'merge-conflict-markers',
  description: 'Disallow unresolved Git merge conflict markers.',
  defaultSeverity: 'error',

  check(ctx) {
    const issues = [];
    let inConflict = false;
    splitLines(ctx.text).forEach(({ content }, i) => {
      const report = (what) => issues.push({ line: i + 1, column: 1, message: `Unresolved merge conflict marker (${what}).` });
      if (START.test(content)) {
        inConflict = true;
        report('start');
      } else if (END.test(content)) {
        inConflict = false;
        report('end');
      } else if (inConflict && BASE.test(content)) {
        report('base');
      } else if (inConflict && MIDDLE.test(content)) {
        // "=======" alone is also a Markdown/reStructuredText heading
        // underline, so it only counts inside a conflict.
        report('separator');
      }
    });
    return issues;
  },
};
