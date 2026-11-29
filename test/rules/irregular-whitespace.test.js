'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/irregular-whitespace');
const { check } = require('../helpers');

test('normal spaces and tabs pass', () => {
  assert.deepEqual(check(rule, 'a b\tc\n', { path: 'x.js' }), []);
});

test('reports no-break and zero-width spaces with their code point', () => {
  const issues = check(rule, 'const x = 1;\nrun:​ make\n', { path: 'ci.yml' });
  assert.deepEqual(issues.map((i) => [i.line, i.column, i.message]), [
    [1, 6, 'Irregular whitespace U+00A0 (NO-BREAK SPACE).'],
    [2, 5, 'Irregular whitespace U+200B (ZERO WIDTH SPACE).'],
  ]);
});

test('a leading BOM is left to the bom rule, but a BOM elsewhere is reported', () => {
  assert.deepEqual(check(rule, '﻿a\n', { path: 'a.js' }), []);
  assert.equal(check(rule, 'a﻿b\n', { path: 'a.js' }).length, 1);
});

test('prose files are skipped unless configured otherwise', () => {
  assert.deepEqual(check(rule, '10 km\n', { path: 'README.md' }), []);
  assert.equal(check(rule, '10 km\n', { path: 'README.md', options: { skipProse: false } }).length, 1);
});

test('joiners used in emoji and some scripts are not flagged', () => {
  assert.deepEqual(check(rule, 'const s = "👩‍💻 می‌خواهم";\n', { path: 'a.js' }), []);
});
