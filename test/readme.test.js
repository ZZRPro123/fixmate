'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadRules } = require('../src/rules');
const { OPTIONS } = require('../src/cli');

const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');

test('the README rules table lists every rule with the right defaults', () => {
  for (const rule of loadRules()) {
    const row = readme.split('\n').find((l) => l.startsWith(`| [\`${rule.id}\`]`));
    assert.ok(row, `README is missing ${rule.id}`);
    const cells = row.split('|').map((c) => c.trim());
    assert.equal(cells[2], rule.defaultSeverity || 'error', `${rule.id} severity`);
    assert.equal(cells[3], typeof rule.fix === 'function' ? '✓' : '', `${rule.id} fixable`);
  }
});

test('the README lists every command-line flag', () => {
  for (const option of OPTIONS) {
    for (const flag of option.flags) assert.ok(readme.includes(flag), `README is missing ${flag}`);
  }
});
