'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildRuleSet, loadConfig } = require('../src/config');
const { defaultRuleSet } = require('../src/engine');
const { loadRules } = require('../src/rules');
const { run, tempDir } = require('./helpers');

const base = () => defaultRuleSet(loadRules());
const severityOf = (entries, id) => entries.find((e) => e.rule.id === id).severity;

test('overrides apply only to matching files, in order', () => {
  const ruleSetFor = buildRuleSet(base(), {
    rules: { 'final-newline': 'warn' },
    overrides: [
      { files: ['*.md'], rules: { 'final-newline': 'off' } },
      { files: ['docs/**'], rules: { 'final-newline': 'error' } },
    ],
  });
  assert.equal(severityOf(ruleSetFor('src/a.js'), 'final-newline'), 'warn');
  assert.equal(severityOf(ruleSetFor('README.md'), 'final-newline'), 'off');
  assert.equal(severityOf(ruleSetFor('docs/guide.md'), 'final-newline'), 'error');
});

test('override options merge with the base options', () => {
  const ruleSetFor = buildRuleSet(base(), {
    rules: { 'line-endings': ['error', { style: 'consistent' }] },
    overrides: [{ files: ['*.cmd'], rules: { 'line-endings': ['warn', { windowsScriptsUseCrlf: false }] } }],
  });
  const entry = ruleSetFor('x.cmd').find((e) => e.rule.id === 'line-endings');
  assert.deepEqual(entry.options, { style: 'consistent', windowsScriptsUseCrlf: false });
});

test('mistakes in overrides are caught when the config loads', () => {
  const bad = (overrides) => () => loadConfig(tempDir({ '.fixmate.json': JSON.stringify({ overrides }) }));
  assert.throws(bad({}), /"overrides" must be an array/);
  assert.throws(bad([{ rules: {} }]), /overrides\[0\]\.files/);
  assert.throws(bad([{ files: ['*'], rule: {} }]), /unknown key "rule"/);
  assert.throws(() => buildRuleSet(base(), { rules: {}, overrides: [{ files: ['*'], rules: { nope: 'off' } }] }), /overrides\[0\]: unknown rule "nope"/);
});

test('the CLI uses overrides', () => {
  const dir = tempDir({
    '.fixmate.json': '{"overrides":[{"files":["generated/"],"rules":{"final-newline":"off"}}]}\n',
    'generated/out.txt': 'x',
    'src/in.txt': 'x',
  });
  const { stdout } = run([], dir);
  assert.match(stdout, /src\/in\.txt/);
  assert.doesNotMatch(stdout, /generated\/out\.txt/);
});
