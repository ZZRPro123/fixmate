'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/trailing-whitespace');
const { check, fix } = require('../helpers');

test('reports spaces and tabs at line ends', () => {
  const issues = check(rule, 'ok\nbad  \nalso bad\t\r\nfine');
  assert.deepEqual(issues.map((i) => [i.line, i.column]), [[2, 4], [3, 9]]);
});

test('ignores clean text', () => {
  assert.deepEqual(check(rule, 'a\nb\n'), []);
});

test('fix removes trailing whitespace and keeps line endings', () => {
  assert.equal(fix(rule, 'a  \r\nb\t\nc'), 'a\r\nb\nc');
});

test('allows Markdown hard breaks by default', () => {
  assert.deepEqual(check(rule, 'line one  \nline two\n', { path: 'README.md' }), []);
  assert.equal(check(rule, 'line one   \n', { path: 'README.md' }).length, 1);
  assert.equal(check(rule, 'line one  \n', { path: 'notes.txt' }).length, 1);
});

test('Markdown hard breaks can be disallowed', () => {
  const issues = check(rule, 'line  \n', { path: 'a.md', options: { allowMarkdownHardBreaks: false } });
  assert.equal(issues.length, 1);
});

test('whitespace-only lines are reported', () => {
  assert.deepEqual(check(rule, 'a\n   \nb').map((i) => i.line), [2]);
  assert.equal(fix(rule, 'a\n   \nb'), 'a\n\nb');
});
