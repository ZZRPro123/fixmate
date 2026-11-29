'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { main } = require('../src/cli');
const { tempDir } = require('./helpers');

const ESC = '\u001b[';

function runWith(argv, io) {
  let stdout = '';
  const code = main(argv, { stdout: (s) => { stdout += s; }, stderr: () => {}, cwd: tempDir({ 'a.txt': 'x  \n' }), ...io });
  return { code, stdout };
}

test('no colour when not writing to a terminal', () => {
  assert.ok(!runWith([], {}).stdout.includes(ESC));
});

test('colour on a terminal', () => {
  const { stdout } = runWith([], { isTTY: true, env: {} });
  assert.ok(stdout.includes(`${ESC}31merror`));
});

test('NO_COLOR and --no-color turn colour off; FORCE_COLOR and --color turn it on', () => {
  assert.ok(!runWith([], { isTTY: true, env: { NO_COLOR: '1' } }).stdout.includes(ESC));
  assert.ok(!runWith(['--no-color'], { isTTY: true, env: {} }).stdout.includes(ESC));
  assert.ok(runWith([], { isTTY: false, env: { FORCE_COLOR: '1' } }).stdout.includes(ESC));
  assert.ok(runWith(['--color'], { isTTY: false, env: { NO_COLOR: '1' } }).stdout.includes(ESC));
});

test('coloured output has the same text once codes are removed', () => {
  const plain = runWith([], {}).stdout;
  // eslint-disable-next-line no-control-regex
  const stripped = runWith(['--color'], {}).stdout.replace(/\u001b\[\d+m/g, '');
  assert.equal(stripped, plain);
});
