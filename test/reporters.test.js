'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, tempDir } = require('./helpers');

test('--format json prints a parseable report', () => {
  const dir = tempDir({ 'a.txt': 'x  \n', 'b.txt': 'ok\n' });
  const { code, stdout } = run(['--format', 'json'], dir);
  assert.equal(code, 1);
  const report = JSON.parse(stdout);
  assert.deepEqual(report.summary, { fileCount: 2, errorCount: 1, warningCount: 0, fixableCount: 1 });
  assert.equal(report.results.length, 2);
  assert.deepEqual(report.results[0], {
    path: 'a.txt',
    errorCount: 1,
    warningCount: 0,
    fixableCount: 1,
    fixed: false,
    issues: [{ ruleId: 'trailing-whitespace', severity: 'error', line: 1, column: 2, message: 'Trailing whitespace.', fixable: true }],
  });
});

test('json output marks fixed files', () => {
  const dir = tempDir({ 'a.txt': 'x  \n' });
  const report = JSON.parse(run(['--fix', '-f', 'json'], dir).stdout);
  assert.equal(report.results[0].fixed, true);
  assert.equal(report.results[0].issues.length, 0);
});

test('an unknown format exits 2', () => {
  const { code, stderr } = run(['--format', 'xml'], tempDir({}));
  assert.equal(code, 2);
  assert.match(stderr, /must be one of: text, json, github/);
});

test('--format github prints workflow annotations', () => {
  const dir = tempDir({ 'src/a,b.txt': 'x  \n', 'c.py': 'if x:\n    a\n\tb\n' });
  const { stdout } = run(['--format', 'github'], dir);
  const lines = stdout.trim().split('\n');
  assert.deepEqual(lines, [
    '::warning file=c.py,line=3,col=1,title=fixmate (mixed-indentation)::Indented with tabs, but most of this file uses spaces.',
    '::error file=src/a%2Cb.txt,line=1,col=2,title=fixmate (trailing-whitespace)::Trailing whitespace.',
    'fixmate: 1 error, 1 warning in 2 files',
  ]);
});

test('github escaping handles newlines, percent signs, colons and commas', () => {
  const { escapeData, escapeProperty } = require('../src/reporters/github');
  assert.equal(escapeData('50% done\nnext'), '50%25 done%0Anext');
  assert.equal(escapeProperty('a:b,c'), 'a%3Ab%2Cc');
});
