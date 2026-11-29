'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/merge-conflict-markers');
const { check } = require('../helpers');

// Markers are built at runtime so this file doesn't trip the rule itself.
const START = '<'.repeat(7);
const BASE = '|'.repeat(7);
const MID = '='.repeat(7);
const END = '>'.repeat(7);

test('reports every marker of a conflict', () => {
  const text = ['a', `${START} HEAD`, 'ours', `${BASE} base`, 'base', MID, 'theirs', `${END} feature`, 'b'].join('\n');
  const issues = check(rule, text);
  assert.deepEqual(issues.map((i) => i.line), [2, 4, 6, 8]);
  assert.match(issues[0].message, /\(start\)/);
  assert.match(issues[3].message, /\(end\)/);
});

test('a separator outside a conflict is a heading underline, not a marker', () => {
  assert.deepEqual(check(rule, `Title\n${MID}\n\ntext\n`), []);
});

test('longer runs and markers in the middle of a line are ignored', () => {
  assert.deepEqual(check(rule, `${START}<\nx ${START} y\n`), []);
});

test('a stray end marker is still reported', () => {
  assert.equal(check(rule, `x\n${END} branch\n`).length, 1);
});
