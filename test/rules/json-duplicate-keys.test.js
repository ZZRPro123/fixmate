'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/json-duplicate-keys');
const { check } = require('../helpers');

test('reports a repeated key with both positions', () => {
  const text = '{\n  "scripts": {},\n  "name": "a",\n  "scripts": {"test": "x"}\n}\n';
  assert.deepEqual(check(rule, text, { path: 'package.json' }), [{
    line: 4,
    column: 3,
    message: 'Duplicate key "scripts" (first defined on line 2). Only the last value is kept.',
  }]);
});

test('the same key in different objects is fine', () => {
  assert.deepEqual(check(rule, '{"a":{"id":1},"b":{"id":2}}', { path: 'x.json' }), []);
});

test('works in JSONC files', () => {
  const text = '{\n  // one\n  "a": 1,\n  "a": 2,\n}\n';
  assert.equal(check(rule, text, { path: 'tsconfig.json' }).length, 1);
});

test('non-JSON files are skipped', () => {
  assert.deepEqual(check(rule, '{"a":1,"a":2}', { path: 'a.js' }), []);
});
