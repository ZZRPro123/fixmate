'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/mixed-indentation');
const { check } = require('../helpers');

test('consistent files pass', () => {
  assert.deepEqual(check(rule, 'a:\n  b: 1\n  c:\n    d: 2\n'), []);
  assert.deepEqual(check(rule, 'func() {\n\tx()\n\t\ty()\n}\n'), []);
});

test('reports lines using the less common style', () => {
  const text = 'if x:\n    a()\n    b()\n\tc()\n';
  const issues = check(rule, text, { path: 'app.py' });
  assert.deepEqual(issues.map((i) => i.line), [4]);
  assert.equal(issues[0].message, 'Indented with tabs, but most of this file uses spaces.');
});

test('on a tie, the style that appears first wins', () => {
  const issues = check(rule, '\ta\n  b\n');
  assert.deepEqual(issues.map((i) => i.line), [2]);
});

test('single-space alignment in block comments is not counted', () => {
  const text = '/**\n * docs\n */\nfunction f() {\n\treturn 1;\n}\n';
  assert.deepEqual(check(rule, text, { path: 'a.js' }), []);
});

test('reports a space before a tab', () => {
  const issues = check(rule, 'x\n \tfoo\n');
  assert.equal(issues[0].message, 'Space followed by a tab in indentation.');
  assert.equal(issues[0].line, 2);
});

test('Makefiles and Markdown are skipped', () => {
  const text = 'all:\n\tcc main.c\nX =  \\\n  y\n';
  assert.deepEqual(check(rule, text, { path: 'Makefile' }), []);
  assert.deepEqual(check(rule, '- a\n\t- b\n  - c\n', { path: 'notes.md' }), []);
});
