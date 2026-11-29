'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { main } = require('../src/cli');
const { tempDir } = require('./helpers');

function runStdin(argv, input, cwd = tempDir({})) {
  let stdout = '';
  let stderr = '';
  const code = main(argv, {
    stdout: (s) => { stdout += s; },
    stderr: (s) => { stderr += s; },
    cwd,
    readStdin: () => Buffer.from(input),
  });
  return { code, stdout, stderr };
}

test('--stdin lints standard input', () => {
  const { code, stdout } = runStdin(['--stdin'], 'x  \n');
  assert.equal(code, 1);
  assert.match(stdout, /^stdin\.txt$/m);
  assert.match(stdout, /trailing-whitespace/);
});

test('--stdin-filename decides which rules apply', () => {
  const { stdout } = runStdin(['--stdin', '--stdin-filename', 'config/app.json'], '{"a":1,}\n');
  assert.match(stdout, /config\/app\.json/);
  assert.match(stdout, /json-syntax/);
});

test('--stdin --fix prints only the fixed text', () => {
  const { code, stdout, stderr } = runStdin(['--stdin', '--fix'], 'a  \nb');
  assert.equal(code, 0);
  assert.equal(stdout, 'a\nb\n');
  assert.equal(stderr, '');
});

test('--stdin --fix passes clean input through unchanged and reports leftovers on stderr', () => {
  assert.equal(runStdin(['--stdin', '--fix'], 'clean\n').stdout, 'clean\n');
  const res = runStdin(['--stdin', '--fix', '--stdin-filename', 'a.json'], '{,}\n');
  assert.equal(res.stdout, '{,}\n');
  assert.match(res.stderr, /json-syntax/);
  assert.equal(res.code, 1);
});

test('--stdin --diff shows the change', () => {
  const { code, stdout } = runStdin(['--stdin', '--diff'], 'a  \n');
  assert.equal(code, 1);
  assert.match(stdout, /^-a  $/m);
});

test('--stdin cannot be combined with paths', () => {
  const { code, stderr } = runStdin(['--stdin', 'src'], '');
  assert.equal(code, 2);
  assert.match(stderr, /cannot be combined/);
});

test('reading real standard input through the bin script', () => {
  const bin = path.join(__dirname, '..', 'bin', 'fixmate.js');
  const out = execFileSync(process.execPath, [bin, '--stdin', '--fix'], { input: 'hello   \n\n\n\n\nworld' });
  assert.equal(out.toString(), 'hello\n\n\nworld\n');
});
