'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { lintFile, defaultRuleSet, MAX_READ_BYTES } = require('../src/engine');
const { loadRules } = require('../src/rules');
const { tempDir } = require('./helpers');

test('files over the read limit are not read, but are size-checked', () => {
  const dir = tempDir({});
  const file = path.join(dir, 'huge.txt');
  const fd = fs.openSync(file, 'w');
  fs.ftruncateSync(fd, MAX_READ_BYTES + 1); // sparse file: no real disk use
  fs.closeSync(fd);
  const result = lintFile(dir, 'huge.txt', defaultRuleSet(loadRules()), { fix: true });
  assert.deepEqual(result.issues.map((i) => i.ruleId), ['large-file']);
  assert.equal(result.output, undefined);
});
