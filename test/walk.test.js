'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { walk, DEFAULT_IGNORES, PathError } = require('../src/walk');
const { createIgnore } = require('../src/ignore');
const { tempDir } = require('./helpers');

const files = {
  'a.txt': 'a',
  'src/b.js': 'b',
  'src/deep/c.md': 'c',
  'node_modules/pkg/index.js': 'x',
  '.git/HEAD': 'ref',
  'dist/out.js': 'd',
};

test('walks directories recursively and skips default ignores', () => {
  const dir = tempDir(files);
  const result = walk(dir, ['.'], { ignore: createIgnore(DEFAULT_IGNORES) });
  assert.deepEqual(result, ['a.txt', 'dist/out.js', 'src/b.js', 'src/deep/c.md']);
});

test('applies extra ignore patterns', () => {
  const dir = tempDir(files);
  const ignore = createIgnore([...DEFAULT_IGNORES, 'dist/', '*.md']);
  assert.deepEqual(walk(dir, ['.'], { ignore }), ['a.txt', 'src/b.js']);
});

test('accepts files and subdirectories as inputs without duplicates', () => {
  const dir = tempDir(files);
  const result = walk(dir, ['src', 'src/b.js', 'a.txt'], { ignore: createIgnore(DEFAULT_IGNORES) });
  assert.deepEqual(result, ['a.txt', 'src/b.js', 'src/deep/c.md']);
});

test('explicitly named files are included even if a pattern ignores them', () => {
  const dir = tempDir(files);
  const result = walk(dir, ['dist/out.js'], { ignore: createIgnore(['dist/']) });
  assert.deepEqual(result, ['dist/out.js']);
});

test('missing inputs raise a PathError', () => {
  const dir = tempDir(files);
  assert.throws(() => walk(dir, ['nope']), PathError);
});

test('symbolic links are skipped', (t) => {
  const dir = tempDir({ 'real/file.txt': 'x' });
  try {
    fs.symlinkSync(path.join(dir, 'real'), path.join(dir, 'loop'), 'dir');
  } catch {
    t.skip('symlinks not supported here');
    return;
  }
  assert.deepEqual(walk(dir, ['.']), ['real/file.txt']);
});
