'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/json-syntax');
const { check } = require('../helpers');

test('valid JSON passes', () => {
  assert.deepEqual(check(rule, '{"name": "x"}\n', { path: 'package.json' }), []);
});

test('reports the line and column of the error', () => {
  const issues = check(rule, '{\n  "a": 1,\n  "b": 2,\n}\n', { path: 'data.json' });
  assert.deepEqual(issues, [{ line: 3, column: 9, message: 'Invalid JSON: Trailing comma is not allowed in JSON.' }]);
});

test('tsconfig and VS Code settings may use comments and trailing commas', () => {
  const text = '{\n  // strict mode\n  "compilerOptions": { "strict": true, },\n}\n';
  assert.deepEqual(check(rule, text, { path: 'tsconfig.json' }), []);
  assert.deepEqual(check(rule, text, { path: 'packages/web/tsconfig.build.json' }), []);
  assert.deepEqual(check(rule, text, { path: '.vscode/settings.json' }), []);
  assert.deepEqual(check(rule, text, { path: 'notes.jsonc' }), []);
  assert.equal(check(rule, text, { path: 'config.json' }).length, 1);
});

test('the jsonc list is configurable', () => {
  const text = '{ /* c */ }';
  assert.deepEqual(check(rule, text, { path: 'app/settings.json', options: { jsonc: ['app/settings.json'] } }), []);
});

test('only .json and .jsonc files are checked', () => {
  assert.deepEqual(check(rule, '{ nope', { path: 'notes.txt' }), []);
});
