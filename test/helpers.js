'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { main } = require('../src/cli');

// Runs the CLI in-process and captures its output.
function run(argv, cwd = process.cwd()) {
  let stdout = '';
  let stderr = '';
  const code = main(argv, {
    stdout: (s) => { stdout += s; },
    stderr: (s) => { stderr += s; },
    cwd,
  });
  return { code, stdout, stderr };
}

// Creates a temporary directory containing the given files.
// `files` maps relative paths to string or Buffer contents.
function tempDir(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fixmate-test-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  return dir;
}

function read(dir, rel) {
  return fs.readFileSync(path.join(dir, rel), 'utf8');
}

// Builds the context a rule receives, for testing rules directly.
function ruleContext(rule, text, { path: file = 'file.txt', options = {}, ...extra } = {}) {
  const buffer = Buffer.from(text);
  return {
    path: file,
    absolutePath: file,
    root: '.',
    text,
    buffer,
    size: buffer.length,
    binary: false,
    validUtf8: true,
    options: { ...(rule.defaultOptions || {}), ...options },
    ...extra,
  };
}

function check(rule, text, settings) {
  const ctx = ruleContext(rule, text, settings);
  if (rule.appliesTo && !rule.appliesTo(ctx.path, ctx.options)) return [];
  return rule.check(ctx);
}

function fix(rule, text, settings) {
  return rule.fix(ruleContext(rule, text, settings));
}

module.exports = { run, tempDir, read, ruleContext, check, fix };
