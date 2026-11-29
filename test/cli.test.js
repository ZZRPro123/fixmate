'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { parseArgs } = require('../src/cli');
const { run } = require('./helpers');
const pkg = require('../package.json');

test('--help prints usage and exits 0', () => {
  const { code, stdout } = run(['--help']);
  assert.equal(code, 0);
  assert.match(stdout, /Usage: fixmate/);
  assert.match(stdout, /--version/);
});

test('--version prints the package version', () => {
  const { code, stdout } = run(['-v']);
  assert.equal(code, 0);
  assert.equal(stdout, `${pkg.version}\n`);
});

test('unknown options exit 2 with a message', () => {
  const { code, stderr } = run(['--nope']);
  assert.equal(code, 2);
  assert.match(stderr, /unknown option: --nope/);
});

test('positional arguments are collected as paths', () => {
  const opts = parseArgs(['a', 'b', '--', '--weird-name']);
  assert.deepEqual(opts.paths, ['a', 'b', '--weird-name']);
});

test('the bin script runs', () => {
  const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'bin', 'fixmate.js'), '--version']);
  assert.equal(out.toString(), `${pkg.version}\n`);
});
