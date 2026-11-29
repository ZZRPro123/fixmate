'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, tempDir } = require('./helpers');

test('reports a clean directory', () => {
  const dir = tempDir({ 'a.txt': 'hello\n', 'b/c.txt': 'world\n' });
  const { code, stdout } = run([], dir);
  assert.equal(code, 0);
  assert.match(stdout, /No problems found in 2 files/);
});

test('a missing path exits 2', () => {
  const dir = tempDir({});
  const { code, stderr } = run(['missing.txt'], dir);
  assert.equal(code, 2);
  assert.match(stderr, /no such file or directory: missing.txt/);
});
