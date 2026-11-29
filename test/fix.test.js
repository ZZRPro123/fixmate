'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, tempDir, read } = require('./helpers');

test('without --fix, files are left alone and problems exit 1', () => {
  const dir = tempDir({ 'a.txt': 'x  \ny' });
  const { code, stdout } = run([], dir);
  assert.equal(code, 1);
  assert.match(stdout, /trailing-whitespace/);
  assert.match(stdout, /can be fixed with --fix/);
  assert.equal(read(dir, 'a.txt'), 'x  \ny');
});

test('--fix rewrites files and exits 0 when everything was fixed', () => {
  const dir = tempDir({ 'a.txt': 'x  \ny', 'clean.txt': 'ok\n' });
  const before = fs.statSync(path.join(dir, 'clean.txt')).mtimeMs;
  const { code, stdout } = run(['--fix'], dir);
  assert.equal(code, 0);
  assert.match(stdout, /No problems found/);
  assert.equal(read(dir, 'a.txt'), 'x\ny\n');
  assert.equal(fs.statSync(path.join(dir, 'clean.txt')).mtimeMs, before);
});

test('fixes from several rules combine', () => {
  const dir = tempDir({ 'a.txt': 'x\n  \n\n' });
  run(['--fix'], dir);
  assert.equal(read(dir, 'a.txt'), 'x\n');
});

test('files that are not valid UTF-8 are never rewritten', () => {
  const bytes = Buffer.from([0x61, 0x20, 0x20, 0xff, 0x0a]);
  const dir = tempDir({ 'latin1.txt': bytes });
  run(['--fix'], dir);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'latin1.txt')), bytes);
});
