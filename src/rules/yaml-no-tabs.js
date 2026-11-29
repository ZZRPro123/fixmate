'use strict';

const { splitLines } = require('../text');

module.exports = {
  id: 'yaml-no-tabs',
  description: 'Disallow tabs for indentation in YAML files.',
  defaultSeverity: 'error',

  appliesTo: (file) => /\.ya?ml$/i.test(file),

  check(ctx) {
    const issues = [];
    splitLines(ctx.text).forEach(({ content }, i) => {
      // Indentation in YAML must be spaces. A line that starts with a tab
      // and has content is always an indentation error; tabs after leading
      // spaces can be legitimate content inside block scalars, so those are
      // left alone. Comment lines are skipped.
      if (content[0] !== '\t') return;
      const rest = content.replace(/^[ \t]+/, '');
      if (!rest || rest.startsWith('#')) return;
      issues.push({ line: i + 1, column: 1, message: 'Tab used for indentation; YAML only allows spaces.' });
    });
    return issues;
  },
};
