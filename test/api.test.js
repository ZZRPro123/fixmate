'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fixmate = require('..');
const { tempDir, read } = require('./helpers');

test('lint scans a directory and returns results and a summary', () => {
  const dir = tempDir({ 'a.txt': 'x  \n', 'b.txt': 'ok\n' });
  const { results, summary } = fixmate.lint({ cwd: dir });
  assert.deepEqual(results.map((r) => r.path), ['a.txt', 'b.txt']);
  assert.equal(summary.errorCount, 1);
});

test('lint with fix returns fixed text but writes nothing until writeFixes', () => {
  const dir = tempDir({ 'a.txt': 'x  \n' });
  const { results } = fixmate.lint({ cwd: dir, fix: true });
  assert.equal(results[0].output, 'x\n');
  assert.equal(read(dir, 'a.txt'), 'x  \n');
  assert.deepEqual(fixmate.writeFixes(results, { cwd: dir }), ['a.txt']);
  assert.equal(read(dir, 'a.txt'), 'x\n');
});

test('lintText checks a string by file name', () => {
  const result = fixmate.lintText('{"a":1,"a":2}\n', { filename: 'data.json', cwd: tempDir({}) });
  assert.deepEqual(result.issues.map((i) => i.ruleId), ['json-duplicate-keys']);
  assert.equal(fixmate.lintText('a  ', { fix: true, cwd: tempDir({}) }).output, 'a\n');
});

test('an explicit config object is used and validated', () => {
  const cwd = tempDir({});
  const result = fixmate.lintText('no newline', { cwd, config: { rules: { 'final-newline': 'off' } } });
  assert.equal(result.issues.length, 0);
  assert.throws(() => fixmate.lintText('', { cwd, config: { rules: { nope: 'off' } } }), fixmate.ConfigError);
});

test('format and rules', () => {
  const dir = tempDir({ 'a.txt': 'x  \n' });
  const { results } = fixmate.lint({ cwd: dir });
  assert.match(fixmate.format(results), /trailing-whitespace/);
  assert.equal(JSON.parse(fixmate.format(results, 'json')).summary.errorCount, 1);
  const rule = fixmate.rules().find((r) => r.id === 'trailing-whitespace');
  assert.deepEqual(rule, {
    id: 'trailing-whitespace',
    description: 'Disallow spaces and tabs at the end of lines.',
    defaultSeverity: 'error',
    defaultOptions: { allowMarkdownHardBreaks: true },
    fixable: true,
  });
});
