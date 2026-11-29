'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const rule = require('../../src/rules/markdown-broken-links');
const { check, tempDir } = require('../helpers');

function checkIn(files, file, text) {
  const dir = tempDir(files);
  return check(rule, text, { path: file, absolutePath: path.join(dir, file) });
}

test('existing relative links and images pass', () => {
  const text = 'See [the guide](docs/guide.md#install), ![logo](img/logo%20dark.png) and [up](../x?raw=1).\n';
  const issues = checkIn({ 'sub/docs/guide.md': '', 'sub/img/logo dark.png': '', 'x': '' }, 'sub/README.md', text);
  assert.deepEqual(issues, []);
});

test('reports missing targets with their position', () => {
  const text = 'Intro\n\nRead [this](docs/missing.md) and [that](<docs/also missing.md>).\n';
  const issues = checkIn({}, 'README.md', text);
  assert.deepEqual(issues.map((i) => [i.line, i.column, i.message]), [
    [3, 13, 'Link target "docs/missing.md" does not exist.'],
    [3, 41, 'Link target "docs/also missing.md" does not exist.'],
  ]);
});

test('checks reference definitions and HTML links', () => {
  const text = '[ref]: ./gone.md "Title"\n\n<img src="assets/gone.png" width="100">\n<a href="ok.md">ok</a>\n';
  const issues = checkIn({ 'ok.md': '' }, 'a.md', text);
  assert.deepEqual(issues.map((i) => i.line), [1, 3]);
});

test('ignores URLs, anchors, site-root links and templates', () => {
  const text = '[a](https://example.com) [b](#section) [c](/docs) [d](mailto:x@y.z) [e]({{ site.url }}/x)\n';
  assert.deepEqual(checkIn({}, 'a.md', text), []);
});

test('ignores code blocks, inline code and front matter', () => {
  const text = '---\nlink: "[x](front.md)"\n---\n```md\n[x](in-fence.md)\n```\nUse `[x](inline.md)` syntax.\n';
  assert.deepEqual(checkIn({}, 'a.md', text), []);
});

test('links with parentheses in the target', () => {
  assert.equal(checkIn({}, 'a.md', '[w](docs/page_(old).md)\n')[0].message, 'Link target "docs/page_(old).md" does not exist.');
});
