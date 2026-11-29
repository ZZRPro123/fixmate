'use strict';

const { parseEnv, isEnvFile } = require('../env');

module.exports = {
  id: 'env-duplicate-keys',
  description: 'Disallow defining the same key twice in a .env file.',
  defaultSeverity: 'error',

  appliesTo: isEnvFile,

  check(ctx) {
    const seen = new Map();
    const issues = [];
    for (const entry of parseEnv(ctx.text).entries) {
      if (seen.has(entry.key)) {
        issues.push({
          line: entry.line,
          column: entry.column,
          message: `Duplicate key ${entry.key} (first defined on line ${seen.get(entry.key)}). Only one of the values is used.`,
        });
      } else {
        seen.set(entry.key, entry.line);
      }
    }
    return issues;
  },
};
