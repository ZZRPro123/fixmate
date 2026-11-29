'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/utf8-valid');
const { decode } = require('../../src/engine');
const { run, tempDir } = require('../helpers');

const { firstInvalidByte } = rule;

function checkBytes(bytes) {
  const buffer = Buffer.from(bytes);
  const { text, validUtf8 } = decode(buffer);
  return rule.check({ path: 'f.txt', buffer, text, validUtf8, options: {} });
}

test('valid UTF-8, including multi-byte characters, passes', () => {
  assert.deepEqual(checkBytes(Buffer.from('héllo — مرحبا 👋\n')), []);
});

test('reports the position and value of the first bad byte', () => {
  const [issue] = checkBytes([0x61, 0x0a, 0x62, 0x63, 0xe9, 0x0a]); // "café" in Latin-1
  assert.equal(issue.line, 2);
  assert.equal(issue.column, 3);
  assert.match(issue.message, /byte 0xE9/);
});

test('firstInvalidByte agrees with a strict decoder on edge cases', () => {
  const cases = [
    [[0xc0, 0x80], 0], // overlong NUL
    [[0xe0, 0x80, 0x80], 0], // overlong
    [[0xed, 0xa0, 0x80], 0], // UTF-16 surrogate
    [[0xf4, 0x90, 0x80, 0x80], 0], // above U+10FFFF
    [[0x41, 0xe2, 0x82], 1], // truncated sequence
    [[0xf0, 0x9f, 0x91, 0x8b], -1], // emoji
    [[0xef, 0xbb, 0xbf, 0x41], -1], // BOM
  ];
  for (const [bytes, expected] of cases) {
    const buf = Buffer.from(bytes);
    assert.equal(firstInvalidByte(buf), expected, `bytes ${bytes}`);
    assert.equal(decode(buf).validUtf8, expected === -1);
  }
});

test('the CLI reports invalid files as errors', () => {
  const dir = tempDir({ 'old.txt': Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]) });
  const { code, stdout } = run([], dir);
  assert.equal(code, 1);
  assert.match(stdout, /utf8-valid/);
});
