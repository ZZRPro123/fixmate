'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createIgnore } = require('../src/ignore');

test('a bare name matches at any depth', () => {
  const ig = createIgnore(['dist']);
  assert.ok(ig.ignores('dist', true));
  assert.ok(ig.ignores('packages/app/dist', true));
  assert.ok(ig.ignores('packages/app/dist/index.js'));
  assert.ok(!ig.ignores('distance.txt'));
});

test('a leading slash anchors to the root', () => {
  const ig = createIgnore(['/build']);
  assert.ok(ig.ignores('build', true));
  assert.ok(!ig.ignores('src/build', true));
});

test('a trailing slash only matches directories', () => {
  const ig = createIgnore(['logs/']);
  assert.ok(ig.ignores('logs', true));
  assert.ok(ig.ignores('logs/today.txt'));
  assert.ok(!ig.ignores('logs'));
});

test('wildcards do not cross directories', () => {
  const ig = createIgnore(['src/*.js']);
  assert.ok(ig.ignores('src/a.js'));
  assert.ok(!ig.ignores('src/lib/a.js'));
  assert.ok(createIgnore(['file?.txt']).ignores('file1.txt'));
});

test('double star matches across directories', () => {
  assert.ok(createIgnore(['**/fixtures/**']).ignores('test/deep/fixtures/a.json'));
  assert.ok(createIgnore(['docs/**/*.md']).ignores('docs/a/b/c.md'));
  assert.ok(createIgnore(['docs/**/*.md']).ignores('docs/c.md'));
  assert.ok(createIgnore(['*.min.js']).ignores('public/js/app.min.js'));
});

test('negation re-includes a file', () => {
  const ig = createIgnore(['*.json', '!package.json']);
  assert.ok(ig.ignores('data.json'));
  assert.ok(!ig.ignores('package.json'));
});

test('comments and blank lines are skipped', () => {
  const ig = createIgnore(['# a comment', '', '   ', 'tmp']);
  assert.equal(ig.ignores('tmp', true), true);
  assert.equal(ig.ignores('# a comment'), false);
});

test('escaped special characters match literally', () => {
  assert.ok(createIgnore(['\\#notes.txt']).ignores('#notes.txt'));
  assert.ok(createIgnore(['a+b.txt']).ignores('a+b.txt'));
});
