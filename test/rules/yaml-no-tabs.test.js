'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/yaml-no-tabs');
const { check } = require('../helpers');

test('space-indented YAML passes', () => {
  assert.deepEqual(check(rule, 'jobs:\n  test:\n    runs-on: ubuntu-latest\n', { path: 'ci.yml' }), []);
});

test('reports lines indented with a tab', () => {
  const text = 'jobs:\n\ttest:\n  \tx: 1\n';
  assert.deepEqual(check(rule, text, { path: '.github/workflows/ci.yaml' }).map((i) => i.line), [2]);
});

test('tabs inside block scalar content are allowed', () => {
  const text = 'script: |\n  make\n  \tindented by tab inside the text\n';
  assert.deepEqual(check(rule, text, { path: 'a.yml' }), []);
});

test('blank and comment lines are ignored', () => {
  assert.deepEqual(check(rule, 'a: 1\n\t\n\t# note\n', { path: 'a.yml' }), []);
});

test('only YAML files are checked', () => {
  assert.deepEqual(check(rule, '\tx', { path: 'main.go' }), []);
});
