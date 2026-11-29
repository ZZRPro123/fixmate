'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, tempDir } = require('./helpers');

const files = { 'a.txt': 'trailing  \nno newline' };

test('--rule runs only the named rules', () => {
  const { stdout } = run(['--rule', 'final-newline'], tempDir(files));
  assert.match(stdout, /final-newline/);
  assert.doesNotMatch(stdout, /trailing-whitespace/);
});

test('--rule accepts comma-separated lists and repeats', () => {
  const { stdout } = run(['--rule=final-newline,bom', '--rule', 'trailing-whitespace'], tempDir(files));
  assert.match(stdout, /final-newline/);
  assert.match(stdout, /trailing-whitespace/);
});

test('--disable turns rules off', () => {
  const { stdout } = run(['--disable', 'final-newline'], tempDir(files));
  assert.doesNotMatch(stdout, /final-newline/);
  assert.match(stdout, /trailing-whitespace/);
});

test('--rule enables a rule the config turned off', () => {
  const dir = tempDir({ ...files, '.fixmate.json': '{"rules":{"final-newline":"off"}}\n' });
  assert.match(run(['--rule', 'final-newline'], dir).stdout, /final-newline/);
});

test('unknown rule names exit 2', () => {
  const { code, stderr } = run(['--disable', 'final-newlines'], tempDir(files));
  assert.equal(code, 2);
  assert.match(stderr, /unknown rule: final-newlines/);
});
