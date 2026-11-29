'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/markdown-heading-increment');
const { check } = require('../helpers');

const md = (text) => check(rule, text, { path: 'README.md' });

test('headings that step down one level pass, and going back up is fine', () => {
  assert.deepEqual(md('# A\n## B\n### C\n## D\n# E\n## F\n'), []);
});

test('reports a skipped level', () => {
  const issues = md('# Title\n\n### Too deep\n');
  assert.deepEqual(issues, [{ line: 3, column: 1, message: 'Heading level jumps from h1 to h3; use h2.' }]);
});

test('the first heading may be at any level', () => {
  assert.deepEqual(md('### Section\n#### Sub\n'), []);
});

test('setext headings are understood', () => {
  assert.deepEqual(rule.headings('Title\n=====\n\nPart\n----\n').map((h) => [h.line, h.level]), [[1, 1], [4, 2]]);
  assert.equal(md('Title\n=====\n\n### Deep\n').length, 1);
});

test('a --- after a blank line or a list item is not a heading', () => {
  assert.deepEqual(rule.headings('Text\n\n---\n- item\n---\n'), []);
});

test('hash lines in code blocks and #hashtags are not headings', () => {
  assert.deepEqual(md('# A\n```sh\n### comment\n```\n#notaheading\n'), []);
});
