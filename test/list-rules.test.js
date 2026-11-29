'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadRules } = require('../src/rules');
const { run } = require('./helpers');

test('--list-rules prints every rule with its severity and whether it is fixable', () => {
  const { code, stdout } = run(['--list-rules']);
  assert.equal(code, 0);
  for (const rule of loadRules()) assert.match(stdout, new RegExp(`^  ${rule.id} `, 'm'));
  assert.match(stdout, /trailing-whitespace\s+error\s+fixable/);
  assert.match(stdout, /merge-conflict-markers\s+error\s+Disallow/);
});

test('every rule has a docs page and a test file', () => {
  const root = path.join(__dirname, '..');
  for (const rule of loadRules()) {
    assert.ok(fs.existsSync(path.join(root, 'docs', 'rules', `${rule.id}.md`)), `docs/rules/${rule.id}.md`);
    assert.ok(fs.existsSync(path.join(root, 'test', 'rules', `${rule.id}.test.js`)), `test/rules/${rule.id}.test.js`);
  }
});
