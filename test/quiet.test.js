'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, tempDir } = require('./helpers');

// One error (trailing whitespace) and one warning (blank lines).
const files = { 'a.txt': 'x  \n', 'b.txt': 'a\n\n\n\nb\n' };
const warnOnly = { 'b.txt': 'a\n\n\n\nb\n' };

test('--quiet hides warnings', () => {
  const { stdout } = run(['--quiet'], tempDir(files));
  assert.match(stdout, /trailing-whitespace/);
  assert.doesNotMatch(stdout, /no-multiple-blank-lines/);
  assert.match(stdout, /1 problem \(1 error, 0 warnings\)/);
});

test('warnings alone exit 0 by default', () => {
  assert.equal(run([], tempDir(warnOnly)).code, 0);
});

test('--max-warnings fails when there are too many warnings', () => {
  const dir = tempDir(warnOnly);
  assert.equal(run(['--max-warnings', '1'], dir).code, 0);
  const res = run(['--max-warnings', '0'], dir);
  assert.equal(res.code, 1);
  assert.match(res.stderr, /1 warning, more than --max-warnings 0/);
});

test('--max-warnings counts warnings hidden by --quiet', () => {
  assert.equal(run(['-q', '--max-warnings=0'], tempDir(warnOnly)).code, 1);
});

test('--max-warnings needs a whole number', () => {
  const { code, stderr } = run(['--max-warnings', 'many'], tempDir({}));
  assert.equal(code, 2);
  assert.match(stderr, /needs a whole number/);
});
