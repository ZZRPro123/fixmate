'use strict';

const { detectEol, positionAt } = require('../text');

const TRAILING_EOLS = /(?:\r\n|\n|\r)*$/;

function countEols(s) {
  return (s.match(/\r\n|\n|\r/g) || []).length;
}

module.exports = {
  id: 'final-newline',
  description: 'Require files to end with exactly one newline.',
  defaultSeverity: 'error',

  check(ctx) {
    const { text } = ctx;
    if (/^\s*$/.test(text)) return [];
    const tail = TRAILING_EOLS.exec(text)[0];
    const n = countEols(tail);
    if (n === 0) {
      return [{ ...positionAt(text, text.length), message: 'File must end with a newline.' }];
    }
    if (n > 1) {
      const firstEol = /^(\r\n|\n|\r)/.exec(tail)[0];
      const pos = positionAt(text, text.length - tail.length + firstEol.length);
      return [{ ...pos, message: `File ends with ${n - 1} extra blank line${n === 2 ? '' : 's'}.` }];
    }
    return [];
  },

  fix(ctx) {
    const { text } = ctx;
    if (/^\s*$/.test(text)) return text;
    const tail = TRAILING_EOLS.exec(text)[0];
    return text.slice(0, text.length - tail.length) + detectEol(text);
  },
};
