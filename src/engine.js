'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Files with a NUL byte near the start are treated as binary.
function isBinary(buffer) {
  const n = Math.min(buffer.length, 8000);
  for (let i = 0; i < n; i++) if (buffer[i] === 0) return true;
  return false;
}

// Decodes UTF-8 strictly. A byte order mark is kept as "\ufeff" so that rules
// can see it. Invalid files are decoded leniently and flagged.
function decode(buffer) {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer), validUtf8: true };
  } catch {
    return { text: buffer.toString('utf8'), validUtf8: false };
  }
}

// Files bigger than this are not read; only rules that declare
// `binary: true` (and look at ctx.size rather than the content) see them.
const MAX_READ_BYTES = 32 * 1024 * 1024;

function loadFile(root, relPath) {
  const absolutePath = path.resolve(root, relPath);
  const { size } = fs.statSync(absolutePath);
  if (size > MAX_READ_BYTES) {
    return { path: relPath, absolutePath, root, buffer: null, size, binary: true, tooLarge: true, text: null, validUtf8: true };
  }
  return fileFromBuffer(root, relPath, fs.readFileSync(absolutePath));
}

// Builds the file object rules see from in-memory content, e.g. stdin.
function fileFromBuffer(root, relPath, buffer) {
  const absolutePath = path.resolve(root, relPath);
  const binary = isBinary(buffer);
  const file = { path: relPath, absolutePath, root, buffer, size: buffer.length, binary, text: null, validUtf8: true };
  if (!binary) Object.assign(file, decode(buffer));
  return file;
}

// Turns a list of rules into rule-set entries using each rule's defaults.
function defaultRuleSet(rules) {
  return rules.map((rule) => ({
    rule,
    severity: rule.defaultSeverity || 'error',
    options: { ...(rule.defaultOptions || {}) },
  }));
}

function applies(entry, file) {
  const { rule } = entry;
  if (entry.severity === 'off') return false;
  if (file.binary && !rule.binary) return false;
  if (rule.appliesTo && !rule.appliesTo(file.path, entry.options)) return false;
  return true;
}

function contextFor(file, entry, text) {
  return { ...file, text, options: entry.options };
}

function checkFile(file, entries, text = file.text) {
  const issues = [];
  for (const entry of entries) {
    if (!applies(entry, file)) continue;
    const found = entry.rule.check(contextFor(file, entry, text)) || [];
    for (const issue of found) {
      issues.push({
        ruleId: entry.rule.id,
        severity: entry.severity,
        line: issue.line || 1,
        column: issue.column || 1,
        message: issue.message,
        fixable: typeof entry.rule.fix === 'function',
      });
    }
  }
  issues.sort((a, b) => a.line - b.line || a.column - b.column || a.ruleId.localeCompare(b.ruleId));
  return issues;
}

function count(issues) {
  let errorCount = 0;
  let warningCount = 0;
  let fixableCount = 0;
  for (const issue of issues) {
    if (issue.severity === 'error') errorCount++;
    else warningCount++;
    if (issue.fixable) fixableCount++;
  }
  return { errorCount, warningCount, fixableCount };
}

const MAX_FIX_PASSES = 5;

// Applies every fixable rule that reports a problem, repeating until the text
// stops changing (one rule's fix can expose work for another). Files that are
// binary or not valid UTF-8 are never fixed, since rewriting them could
// corrupt data.
function fixText(file, entries) {
  let text = file.text;
  if (file.binary || !file.validUtf8 || text === null) return text;
  for (let pass = 0; pass < MAX_FIX_PASSES; pass++) {
    const before = text;
    for (const entry of entries) {
      if (typeof entry.rule.fix !== 'function' || !applies(entry, file)) continue;
      const ctx = contextFor(file, entry, text);
      const found = entry.rule.check(ctx) || [];
      if (found.length) text = entry.rule.fix(ctx);
    }
    if (text === before) break;
  }
  return text;
}

// Lints one file. `ruleSet` is a list of entries or a function from a file
// path to a list of entries (so settings can differ per file).
// With `fix: true`, the result's `output` holds the fixed text when it
// differs from the original; issues are those that remain after fixing.
function lintFile(root, relPath, ruleSet, options = {}) {
  return lintLoaded(loadFile(root, relPath), ruleSet, options);
}

// Like lintFile, but for content that is already in memory.
function lintBuffer(root, relPath, buffer, ruleSet, options = {}) {
  return lintLoaded(fileFromBuffer(root, relPath, buffer), ruleSet, options);
}

function lintLoaded(file, ruleSet, { fix = false } = {}) {
  const relPath = file.path;
  const entries = typeof ruleSet === 'function' ? ruleSet(relPath) : ruleSet;
  const result = { path: relPath };
  let text = file.text;
  if (fix) {
    const fixed = fixText(file, entries);
    if (fixed !== file.text) {
      result.output = fixed;
      result.original = file.text;
      text = fixed;
    }
  }
  const issues = checkFile(file, entries, text);
  return { ...result, issues, ...count(issues) };
}

function summarize(results) {
  const total = { fileCount: results.length, errorCount: 0, warningCount: 0, fixableCount: 0 };
  for (const r of results) {
    total.errorCount += r.errorCount;
    total.warningCount += r.warningCount;
    total.fixableCount += r.fixableCount;
  }
  return total;
}

module.exports = { MAX_READ_BYTES, lintFile, lintBuffer, fixText, checkFile, loadFile, defaultRuleSet, summarize, isBinary, decode, count, applies, contextFor };
