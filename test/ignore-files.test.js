'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, tempDir } = require('./helpers');

const bad = 'x  \n';

function scanned(dir) {
  const report = JSON.parse(run(['-f', 'json'], dir).stdout);
  return report.results.map((r) => r.path);
}

test('files listed in .gitignore are skipped', () => {
  const dir = tempDir({ '.gitignore': 'dist/\n*.log\n', 'dist/out.js': bad, 'debug.log': bad, 'src/a.js': 'ok\n' });
  assert.deepEqual(scanned(dir), ['.gitignore', 'src/a.js']);
});

test('"gitignore": false scans git-ignored files too', () => {
  const dir = tempDir({ '.gitignore': 'dist/\n', '.fixmate.json': '{"gitignore":false}\n', 'dist/out.js': 'ok\n' });
  assert.ok(scanned(dir).includes('dist/out.js'));
});

test('.fixmateignore and the config "ignore" list are applied', () => {
  const dir = tempDir({
    '.fixmateignore': '# vendored code\nvendor/\n',
    '.fixmate.json': '{"ignore":["*.snap"]}\n',
    'vendor/lib.js': bad,
    'test/__snapshots__/a.snap': bad,
    'src/a.js': 'ok\n',
  });
  assert.deepEqual(scanned(dir), ['.fixmate.json', '.fixmateignore', 'src/a.js']);
});

test('a later source can re-include something an earlier one ignored', () => {
  const dir = tempDir({ '.gitignore': '*.env\n', '.fixmate.json': '{"ignore":["!example.env"]}\n', 'example.env': 'A=1\n', 'local.env': 'A=1\n' });
  const files = scanned(dir);
  assert.ok(files.includes('example.env'));
  assert.ok(!files.includes('local.env'));
});

test('invalid ignore settings are config errors', () => {
  assert.equal(run([], tempDir({ '.fixmate.json': '{"ignore":"dist"}\n' })).code, 2);
  assert.equal(run([], tempDir({ '.fixmate.json': '{"gitignore":"no"}\n' })).code, 2);
});
