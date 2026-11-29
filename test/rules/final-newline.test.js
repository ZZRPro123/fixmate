'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/final-newline');
const { check, fix } = require('../helpers');

test('accepts exactly one final newline', () => {
  assert.deepEqual(check(rule, 'a\nb\n'), []);
  assert.deepEqual(check(rule, 'a\r\n'), []);
});

test('ignores empty and whitespace-only files', () => {
  assert.deepEqual(check(rule, ''), []);
  assert.deepEqual(check(rule, '\n\n'), []);
});

test('reports a missing final newline at the end of the last line', () => {
  assert.deepEqual(check(rule, 'a\nbc'), [{ line: 2, column: 3, message: 'File must end with a newline.' }]);
});

test('reports extra blank lines at the end', () => {
  const [issue] = check(rule, 'a\n\n\n');
  assert.equal(issue.line, 2);
  assert.match(issue.message, /2 extra blank lines/);
});

test('fix adds or trims the final newline using the file\'s line ending', () => {
  assert.equal(fix(rule, 'a\nb'), 'a\nb\n');
  assert.equal(fix(rule, 'a\r\nb'), 'a\r\nb\r\n');
  assert.equal(fix(rule, 'a\n\n\n'), 'a\n');
});
