'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/bidi-control');
const { check } = require('../helpers');

const RLO = String.fromCharCode(0x202e);
const LRI = String.fromCharCode(0x2066);
const PDI = String.fromCharCode(0x2069);

test('reports override and isolate characters in code', () => {
  const text = `if (accessLevel != "user${RLO} ${LRI}// Check if admin${PDI} ${LRI}") {\n`;
  const issues = check(rule, text, { path: 'auth.js' });
  assert.deepEqual(issues.map((i) => i.column), [25, 27, 45, 47]);
  assert.match(issues[0].message, /U\+202E \(RIGHT-TO-LEFT OVERRIDE\)/);
});

test('plain right-to-left text and LRM/RLM marks are fine', () => {
  assert.deepEqual(check(rule, 'const greeting = "مرحبا\u200f";\n', { path: 'a.js' }), []);
});

test('prose files are skipped by default', () => {
  assert.deepEqual(check(rule, `x${RLO}y\n`, { path: 'notes.md' }), []);
  assert.equal(check(rule, `x${RLO}y\n`, { path: 'notes.md', options: { skipProse: false } }).length, 1);
});
