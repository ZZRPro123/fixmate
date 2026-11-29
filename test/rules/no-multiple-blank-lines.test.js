'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/no-multiple-blank-lines');
const { check, fix } = require('../helpers');

test('allows up to two blank lines by default', () => {
  assert.deepEqual(check(rule, 'a\n\n\nb\n'), []);
});

test('reports the first extra blank line of a long run', () => {
  const issues = check(rule, 'a\n\n\n\n\nb\n');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 4);
  assert.equal(issues[0].message, '4 consecutive blank lines (at most 2 allowed).');
});

test('whitespace-only lines count as blank', () => {
  assert.equal(check(rule, 'a\n \n\t\n  \nb').length, 1);
});

test('blank lines at the end of the file are left to final-newline', () => {
  assert.deepEqual(check(rule, 'a\n\n\n\n\n'), []);
});

test('fix keeps the allowed number of blank lines', () => {
  assert.equal(fix(rule, 'a\n\n\n\n\nb\n'), 'a\n\n\nb\n');
  assert.equal(fix(rule, 'a\r\n\r\n\r\n\r\nb', { options: { max: 1 } }), 'a\r\n\r\nb');
});

test('max can be zero', () => {
  assert.equal(fix(rule, 'a\n\nb\n', { options: { max: 0 } }), 'a\nb\n');
});

test('an invalid max is a clear error', () => {
  assert.throws(() => check(rule, 'a', { options: { max: -1 } }), /max must be a whole number/);
});
