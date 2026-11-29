'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadConfig, applyRuleSettings, ConfigError } = require('../src/config');
const { defaultRuleSet } = require('../src/engine');
const { loadRules } = require('../src/rules');
const { run, tempDir } = require('./helpers');

const entries = () => defaultRuleSet(loadRules());
const find = (list, id) => list.find((e) => e.rule.id === id);

test('no config file means defaults', () => {
  const dir = tempDir({});
  assert.deepEqual(loadConfig(dir), { config: { rules: {}, ignore: [], gitignore: true }, file: null });
});

test('finds .fixmate.json in a parent directory', () => {
  const dir = tempDir({ '.fixmate.json': '{"rules":{}}', 'sub/x.txt': '' });
  assert.equal(loadConfig(path.join(dir, 'sub')).file, path.join(dir, '.fixmate.json'));
});

test('severity strings and [severity, options] arrays are applied', () => {
  const out = applyRuleSettings(entries(), {
    'final-newline': 'off',
    'no-multiple-blank-lines': ['error', { max: 1 }],
  });
  assert.equal(find(out, 'final-newline').severity, 'off');
  assert.equal(find(out, 'no-multiple-blank-lines').severity, 'error');
  assert.deepEqual(find(out, 'no-multiple-blank-lines').options, { max: 1 });
  assert.equal(find(out, 'trailing-whitespace').severity, 'error');
});

test('options are merged with the defaults', () => {
  const out = applyRuleSettings(entries(), { 'line-endings': ['error', { style: 'crlf' }] });
  assert.deepEqual(find(out, 'line-endings').options, { style: 'crlf', windowsScriptsUseCrlf: true });
});

test('typos are reported clearly', () => {
  assert.throws(() => applyRuleSettings(entries(), { 'trailing-whitespaces': 'off' }), /unknown rule "trailing-whitespaces"/);
  assert.throws(() => applyRuleSettings(entries(), { 'final-newline': 'warning' }), /severity "warning"/);
  assert.throws(() => applyRuleSettings(entries(), { 'line-endings': ['error', { styl: 'lf' }] }), /no option "styl".*known options: style/);
  assert.throws(() => applyRuleSettings(entries(), { 'bom': ['error', 'x'] }), ConfigError);
});

test('invalid config files are rejected', () => {
  assert.throws(() => loadConfig(tempDir({ '.fixmate.json': '{ nope' })), /not valid JSON/);
  assert.throws(() => loadConfig(tempDir({ '.fixmate.json': '[]' })), /must contain a JSON object/);
  assert.throws(() => loadConfig(tempDir({ '.fixmate.json': '{"rule": {}}' })), /unknown key "rule"/);
});

test('the CLI applies the config file', () => {
  const dir = tempDir({ '.fixmate.json': '{"rules":{"final-newline":"off"}}', 'a.txt': 'no newline' });
  assert.equal(run([], dir).code, 0);
});

test('--config points at another file and config errors exit 2', () => {
  const dir = tempDir({ 'cfg/strict.json': '{"rules":{"final-newline":"warn"}}', 'a.txt': 'x' });
  const res = run(['--config', 'cfg/strict.json', 'a.txt'], dir);
  assert.equal(res.code, 0);
  assert.match(res.stdout, /warning/);
  const bad = run(['--config', 'missing.json'], dir);
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /config file not found/);
});
