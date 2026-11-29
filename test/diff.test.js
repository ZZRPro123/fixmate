'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { unifiedDiff, editScript } = require('../src/diff');
const { run, tempDir, read } = require('./helpers');

test('equal texts give an empty diff', () => {
  assert.equal(unifiedDiff('a\n', 'a\n', 'x'), '');
});

test('a one-line change with context', () => {
  const before = 'one\ntwo\nthree  \nfour\nfive\n';
  const after = 'one\ntwo\nthree\nfour\nfive\n';
  assert.equal(unifiedDiff(before, after, 'f.txt'), [
    '--- a/f.txt',
    '+++ b/f.txt',
    '@@ -1,5 +1,5 @@',
    ' one',
    ' two',
    '-three  ',
    '+three',
    ' four',
    ' five',
    '',
  ].join('\n'));
});

test('distant changes become separate hunks', () => {
  const before = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n') + '\n';
  const after = before.replace('line 2\n', 'LINE 2\n').replace('line 19\n', 'LINE 19\n');
  const diff = unifiedDiff(before, after, 'f');
  assert.deepEqual(diff.match(/^@@.*@@$/gm), ['@@ -1,5 +1,5 @@', '@@ -16,5 +16,5 @@']);
});

test('line ending and final newline changes are visible', () => {
  assert.match(unifiedDiff('a\r\nb\r\n', 'a\nb\n', 'f'), /^-a␍$/m);
  assert.match(unifiedDiff('a', 'a\n', 'f'), /-a\n\\ No newline at end of file\n\+a/);
});

test('editScript finds a minimal set of edits', () => {
  const ops = editScript(['a', 'b', 'c', 'd'], ['a', 'c', 'x', 'd']);
  assert.deepEqual(ops, [[' ', 'a'], ['-', 'b'], [' ', 'c'], ['+', 'x'], [' ', 'd']]);
});

test('--diff shows what --fix would change without writing', () => {
  const dir = tempDir({ 'a.txt': 'x  \ny', 'ok.txt': 'fine\n' });
  const { code, stdout } = run(['--diff'], dir);
  assert.equal(code, 1);
  assert.match(stdout, /^--- a\/a\.txt$/m);
  assert.match(stdout, /^\+x$/m);
  assert.doesNotMatch(stdout, /ok\.txt/);
  assert.equal(read(dir, 'a.txt'), 'x  \ny');
});

test('--diff exits 0 when nothing would change', () => {
  const { code, stdout } = run(['--diff'], tempDir({ 'ok.txt': 'fine\n' }));
  assert.equal(code, 0);
  assert.equal(stdout, '');
});
