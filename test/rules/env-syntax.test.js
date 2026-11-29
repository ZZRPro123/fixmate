'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/env-syntax');
const { check } = require('../helpers');

test('valid .env files pass', () => {
  assert.deepEqual(check(rule, 'A=1\n# c\nexport B="two words"\n', { path: '.env' }), []);
});

test('reports syntax errors and spaces around =', () => {
  const issues = check(rule, 'A=1\nNOT A PAIR\nB = 2\n', { path: '.env.local' });
  assert.deepEqual(issues.map((i) => i.line), [2, 3]);
  assert.match(issues[1].message, /Spaces around "=" in B/);
});

test('only .env files are checked', () => {
  assert.deepEqual(check(rule, 'NOT A PAIR\n', { path: 'notes.txt' }), []);
  assert.deepEqual(check(rule, 'use flake\n', { path: '.envrc' }), []);
});
