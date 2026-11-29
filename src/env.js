'use strict';

const path = require('node:path');
const { splitLines } = require('./text');

// .env, .env.local, .env.example, docker.env, ... but not .envrc (a shell
// script used by direnv).
function isEnvFile(file) {
  const base = path.posix.basename(file);
  return /^\.env(\..+)?$/.test(base) || /^[^.].*\.env$/.test(base);
}

const LINE = /^(\s*)(export\s+)?([^=]*?)(\s*)=(.*)$/;
const KEY = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const QUOTES = ['"', "'", '`'];

// Index of the closing quote in `s` at or after `from`, or -1.
// Double quotes and backticks may contain backslash-escaped quotes.
function closingQuote(s, quote, from) {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\' && quote !== "'") i++;
    else if (s[i] === quote) return i;
  }
  return -1;
}

// Parses .env text in the common dotenv dialect: KEY=value, optional
// "export ", # comments, and single, double or backtick quotes, which may
// span lines. Returns the entries found and any syntax errors.
function parseEnv(text) {
  const lines = splitLines(text);
  const entries = [];
  const errors = [];

  for (let i = 0; i < lines.length; i++) {
    const content = lines[i].content;
    const lineNo = i + 1;
    const trimmed = content.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const m = LINE.exec(content);
    if (!m) {
      errors.push({ line: lineNo, column: 1, message: 'Expected KEY=VALUE.' });
      continue;
    }
    const [, indent, exported = '', key, spaceBefore, rawValue] = m;
    const keyColumn = indent.length + exported.length + 1;
    if (!KEY.test(key)) {
      errors.push({ line: lineNo, column: keyColumn, message: key ? `Invalid key ${JSON.stringify(key)}.` : 'Missing key before "=".' });
      continue;
    }

    const valueStart = rawValue.length - rawValue.trimStart().length;
    const value = rawValue.trimStart();
    const entry = {
      key,
      line: lineNo,
      column: keyColumn,
      value: '',
      quoted: false,
      spaceAroundEquals: spaceBefore.length > 0 || (valueStart > 0 && value !== ''),
    };

    const quote = QUOTES.find((q) => value.startsWith(q));
    if (quote) {
      entry.quoted = true;
      let close = closingQuote(value, quote, 1);
      if (close !== -1) {
        entry.value = value.slice(1, close);
        const after = value.slice(close + 1);
        if (after.trim() && !/^\s+#/.test(after)) {
          errors.push({ line: lineNo, column: content.length - after.length + 1, message: 'Unexpected text after the closing quote.' });
        }
      } else {
        // The value continues on following lines until the closing quote.
        const parts = [value.slice(1)];
        let j = i + 1;
        for (; j < lines.length; j++) {
          close = closingQuote(lines[j].content, quote, 0);
          if (close !== -1) {
            parts.push(lines[j].content.slice(0, close));
            break;
          }
          parts.push(lines[j].content);
        }
        if (j === lines.length) {
          errors.push({ line: lineNo, column: content.length - value.length + 1, message: `Unterminated ${quote} quoted value.` });
          break;
        }
        entry.value = parts.join('\n');
        i = j;
      }
    } else {
      entry.value = value.replace(/\s+#.*$/, '').trim();
    }
    entries.push(entry);
  }
  return { entries, errors };
}

module.exports = { parseEnv, isEnvFile };
