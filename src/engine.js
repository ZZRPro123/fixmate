'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Files with a NUL byte near the start are treated as binary.
function isBinary(buffer) {
  const n = Math.min(buffer.length, 8000);
  for (let i = 0; i < n; i++) if (buffer[i] === 0) return true;
  return false;
}

// Decodes UTF-8 strictly. A byte order mark is kept as "﻿" so that rules
// can see it. Invalid files are decoded leniently and flagged.
function decode(buffer) {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer), validUtf8: true };
  } catch {
    return { text: buffer.toString('utf8'), validUtf8: false };
  }
}

function loadFile(root, relPath) {
  const absolutePath = path.resolve(root, relPath);
  const buffer = fs.readFileSync(absolutePath);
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

// Lints one file. `ruleSet` is a list of entries or a function from a file
// path to a list of entries (so settings can differ per file).
function lintFile(root, relPath, ruleSet) {
  const entries = typeof ruleSet === 'function' ? ruleSet(relPath) : ruleSet;
  const file = loadFile(root, relPath);
  const issues = checkFile(file, entries);
  return { path: relPath, issues, ...count(issues) };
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

module.exports = { lintFile, checkFile, loadFile, defaultRuleSet, summarize, isBinary, decode, count, applies, contextFor };
