'use strict';

const { parseEnv, isEnvFile } = require('../env');

module.exports = {
  id: 'env-syntax',
  description: 'Require .env files to use KEY=VALUE lines that every dotenv parser understands.',
  defaultSeverity: 'error',

  appliesTo: isEnvFile,

  check(ctx) {
    const { entries, errors } = parseEnv(ctx.text);
    const issues = [...errors];
    for (const entry of entries) {
      if (entry.spaceAroundEquals) {
        issues.push({
          line: entry.line,
          column: entry.column,
          message: `Spaces around "=" in ${entry.key}; some tools (such as docker --env-file) read them as part of the key or value.`,
        });
      }
    }
    return issues;
  },
};
