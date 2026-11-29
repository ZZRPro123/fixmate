'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadRules } = require('../src/rules');
const { loadConfig } = require('../src/config');
const { run, tempDir, read } = require('./helpers');

test('--init writes a config listing every rule at its default severity', () => {
  const dir = tempDir({});
  const { code, stdout } = run(['--init'], dir);
  assert.equal(code, 0);
  assert.match(stdout, /Created \.fixmate\.json/);
  const config = JSON.parse(read(dir, '.fixmate.json'));
  assert.deepEqual(Object.keys(config.rules), loadRules().map((r) => r.id));
  assert.equal(config.rules['mixed-indentation'], 'warn');
  assert.doesNotThrow(() => loadConfig(dir));
});

test('the generated config passes fixmate itself', () => {
  const dir = tempDir({});
  run(['--init'], dir);
  assert.equal(run([], dir).code, 0);
});

test('--init refuses to overwrite an existing config', () => {
  const dir = tempDir({ '.fixmate.json': '{"rules":{}}\n' });
  const { code, stderr } = run(['--init'], dir);
  assert.equal(code, 2);
  assert.match(stderr, /already exists/);
  assert.equal(read(dir, '.fixmate.json'), '{"rules":{}}\n');
});
