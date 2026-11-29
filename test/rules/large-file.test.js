'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/large-file');
const { lintFile, defaultRuleSet } = require('../../src/engine');
const { tempDir } = require('../helpers');

test('files under the limit pass', () => {
  assert.deepEqual(rule.check({ size: 1024, options: { maxKilobytes: 1 } }), []);
});

test('files over the limit are reported with readable sizes', () => {
  const [issue] = rule.check({ size: 6 * 1024 * 1024, options: { maxKilobytes: 5120 } });
  assert.match(issue.message, /File is 6\.0 MB, over the 5\.0 MB limit/);
  assert.equal(rule.formatSize(1500), '2 KB');
});

test('binary files are checked too', () => {
  const dir = tempDir({ 'video.bin': Buffer.alloc(3000, 0) });
  const entries = defaultRuleSet([rule]).map((e) => ({ ...e, options: { maxKilobytes: 2 } }));
  const result = lintFile(dir, 'video.bin', entries);
  assert.equal(result.warningCount, 1);
});

test('an invalid limit is a clear error', () => {
  assert.throws(() => rule.check({ size: 1, options: { maxKilobytes: '1MB' } }), /maxKilobytes must be a positive number/);
});
