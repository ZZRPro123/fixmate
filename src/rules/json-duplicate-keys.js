'use strict';

const { positionAt } = require('../text');
const jsonSyntax = require('./json-syntax');

module.exports = {
  id: 'json-duplicate-keys',
  description: 'Disallow duplicate keys in JSON objects.',
  defaultSeverity: 'error',
  defaultOptions: { jsonc: jsonSyntax.defaultOptions.jsonc },

  appliesTo: jsonSyntax.appliesTo,

  check(ctx) {
    // Syntax errors are json-syntax's job; duplicates found before the
    // error are still reported.
    const { duplicates } = jsonSyntax.parseFor(ctx);
    return duplicates.map((dup) => {
      const first = positionAt(ctx.text, dup.firstIndex);
      return {
        ...positionAt(ctx.text, dup.index),
        message: `Duplicate key ${JSON.stringify(dup.key)} (first defined on line ${first.line}). Only the last value is kept.`,
      };
    });
  },
};
