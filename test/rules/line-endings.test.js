'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/line-endings');
const { check, fix } = require('../helpers');

test('accepts LF files by default', () => {
  assert.deepEqual(check(rule, 'a\nb\n'), []);
  assert.deepEqual(check(rule, 'no newline'), []);
});

test('reports CRLF and CR in one summary issue at the first bad line', () => {
  const issues = check(rule, 'a\nb\r\nc\r\nd\re\n');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 2);
  assert.equal(issues[0].message, 'Expected LF line endings; 2 lines use CRLF, 1 line uses CR.');
});

test('fix converts every line ending', () => {
  assert.equal(fix(rule, 'a\r\nb\rc\n'), 'a\nb\nc\n');
  assert.equal(fix(rule, 'a\nb\n', { options: { style: 'crlf' } }), 'a\r\nb\r\n');
});

test('consistent style follows the first line ending in the file', () => {
  const options = { style: 'consistent' };
  assert.deepEqual(check(rule, 'a\r\nb\r\n', { options }), []);
  assert.equal(check(rule, 'a\r\nb\nc\r\n', { options })[0].message, 'Expected CRLF line endings; 1 line uses LF.');
});

test('Windows batch files expect CRLF unless disabled', () => {
  assert.equal(check(rule, 'echo hi\n', { path: 'build.cmd' }).length, 1);
  assert.deepEqual(check(rule, 'echo hi\r\n', { path: 'run.BAT' }), []);
  assert.deepEqual(check(rule, 'echo hi\n', { path: 'run.bat', options: { windowsScriptsUseCrlf: false } }), []);
});

test('an invalid style is a clear error', () => {
  assert.throws(() => check(rule, 'a\n', { options: { style: 'unix' } }), /style must be/);
});
