'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const rule = require('../../src/rules/bom');
const { check, fix, run, tempDir } = require('../helpers');

test('reports a BOM', () => {
  assert.equal(check(rule, '\ufeff{}\n').length, 1);
  assert.deepEqual(check(rule, '{}\n'), []);
});

test('fix removes the BOM only', () => {
  assert.equal(fix(rule, '\ufeffa\ufeffb'), 'a\ufeffb');
});

test('PowerShell files are allowed a BOM by default', () => {
  assert.deepEqual(check(rule, '\ufeffWrite-Host hi\n', { path: 'scripts/setup.PS1' }), []);
  assert.equal(check(rule, '\ufeffx\n', { path: 'a.ps1', options: { allowedExtensions: [] } }).length, 1);
});

test('--fix strips the BOM bytes from disk', () => {
  const dir = tempDir({ 'data.json': Buffer.from([0xef, 0xbb, 0xbf, 0x7b, 0x7d, 0x0a]) });
  run(['--fix'], dir);
  assert.deepEqual([...fs.readFileSync(path.join(dir, 'data.json'))], [0x7b, 0x7d, 0x0a]);
});
