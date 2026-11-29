'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Every other .js file in this directory is a rule. Adding a rule means
// adding a file here (plus its test and docs); nothing needs registering.
function loadRules() {
  return fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.js') && f !== 'index.js')
    .map((f) => {
      const rule = require(path.join(__dirname, f));
      validateRule(rule, f);
      return rule;
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function validateRule(rule, file) {
  const problems = [];
  if (typeof rule.id !== 'string' || !rule.id) problems.push('missing id');
  if (typeof rule.description !== 'string') problems.push('missing description');
  if (typeof rule.check !== 'function') problems.push('missing check()');
  if (rule.fix !== undefined && typeof rule.fix !== 'function') problems.push('fix must be a function');
  if (rule.defaultSeverity !== undefined && !['error', 'warn'].includes(rule.defaultSeverity)) {
    problems.push('defaultSeverity must be "error" or "warn"');
  }
  if (problems.length) throw new Error(`invalid rule in ${file}: ${problems.join(', ')}`);
}

module.exports = { loadRules, validateRule };
