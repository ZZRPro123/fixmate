'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/env-duplicate-keys');
const { check } = require('../helpers');

test('reports a key defined twice', () => {
  const issues = check(rule, 'PORT=3000\nHOST=localhost\nexport PORT=8080\n', { path: '.env' });
  assert.deepEqual(issues, [{
    line: 3,
    column: 8,
    message: 'Duplicate key PORT (first defined on line 1). Only one of the values is used.',
  }]);
});

test('commented-out keys and text inside multi-line values do not count', () => {
  const text = 'A=1\n# A=2\nCERT="line\nA=not a key\n"\n';
  assert.deepEqual(check(rule, text, { path: '.env' }), []);
});

test('keys are case sensitive', () => {
  assert.deepEqual(check(rule, 'path=a\nPATH=b\n', { path: '.env' }), []);
});
