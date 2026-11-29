'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { lintFile, defaultRuleSet, isBinary, decode, summarize } = require('../src/engine');
const { splitLines, joinLines, positionAt, detectEol } = require('../src/text');
const { loadRules, validateRule } = require('../src/rules');
const { tempDir } = require('./helpers');

const shoutRule = {
  id: 'no-shouting',
  description: 'test rule',
  check(ctx) {
    return splitLines(ctx.text)
      .map((l, i) => (l.content.includes('SHOUT') ? { line: i + 1, column: l.content.indexOf('SHOUT') + 1, message: 'Shouting.' } : null))
      .filter(Boolean);
  },
};

test('lintFile runs rules and counts issues', () => {
  const dir = tempDir({ 'a.txt': 'hi\nSHOUT\n' });
  const result = lintFile(dir, 'a.txt', defaultRuleSet([shoutRule]));
  assert.equal(result.errorCount, 1);
  assert.deepEqual(result.issues[0], {
    ruleId: 'no-shouting', severity: 'error', line: 2, column: 1, message: 'Shouting.', fixable: false,
  });
});

test('binary files are skipped by text rules', () => {
  const dir = tempDir({ 'img.bin': Buffer.from([0x53, 0x48, 0x00, 0x4f]) });
  const result = lintFile(dir, 'img.bin', defaultRuleSet([shoutRule]));
  assert.equal(result.issues.length, 0);
});

test('rules set to off do not run', () => {
  const dir = tempDir({ 'a.txt': 'SHOUT' });
  const result = lintFile(dir, 'a.txt', [{ rule: shoutRule, severity: 'off', options: {} }]);
  assert.equal(result.issues.length, 0);
});

test('summarize adds up results', () => {
  const total = summarize([
    { errorCount: 1, warningCount: 2, fixableCount: 1 },
    { errorCount: 3, warningCount: 0, fixableCount: 0 },
  ]);
  assert.deepEqual(total, { fileCount: 2, errorCount: 4, warningCount: 2, fixableCount: 1 });
});

test('isBinary and decode', () => {
  assert.equal(isBinary(Buffer.from('plain text')), false);
  assert.equal(isBinary(Buffer.from([1, 0, 2])), true);
  assert.deepEqual(decode(Buffer.from('\ufeffhi')), { text: '\ufeffhi', validUtf8: true });
  assert.equal(decode(Buffer.from([0xff, 0xfe, 0x41])).validUtf8, false);
});

test('splitLines keeps line endings and joinLines restores the text', () => {
  const text = 'a\r\nb\nc\rd';
  const lines = splitLines(text);
  assert.deepEqual(lines.map((l) => l.eol), ['\r\n', '\n', '\r', '']);
  assert.equal(joinLines(lines), text);
  assert.deepEqual(splitLines(''), [{ content: '', eol: '' }]);
});

test('positionAt and detectEol', () => {
  assert.deepEqual(positionAt('ab\r\ncd', 4), { line: 2, column: 1 });
  assert.deepEqual(positionAt('abc', 2), { line: 1, column: 3 });
  assert.equal(detectEol('a\r\nb\r\nc\n'), '\r\n');
  assert.equal(detectEol('no newline'), '\n');
});

test('validateRule rejects malformed rules', () => {
  assert.throws(() => validateRule({ id: 'x' }, 'x.js'), /missing description/);
  assert.doesNotThrow(() => validateRule(shoutRule, 'shout.js'));
});

test('loadRules returns valid rules sorted by id', () => {
  const ids = loadRules().map((r) => r.id);
  assert.deepEqual(ids, [...ids].sort());
});
