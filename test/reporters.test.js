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
  assert.match(stderr, /must be one of: text, json/);
});
