'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { proseLines, MARKDOWN_FILE } = require('../markdown');

// Link destinations: inline links and images "](target)", reference
// definitions "[id]: target", and HTML href/src attributes.
const PATTERNS = [
  /\]\(\s*(<[^>\n]*>|(?:[^\s()]|\([^\s()]*\))+)/g,
  /^ {0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/g,
  /<(?:a|img|source)\b[^>]*?\s(?:href|src)\s*=\s*["']([^"']+)["']/gi,
];

// Returns the local file path a link points to, or null for links that
// can't or shouldn't be checked on disk.
function localTarget(raw) {
  let target = raw.replace(/^<|>$/g, '').trim();
  if (!target || target.startsWith('#') || target.startsWith('/')) return null; // anchors; site-root links depend on hosting
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return null; // http:, mailto:, data:, ...
  if (target.includes('{{') || target.includes('{%')) return null; // templates
  target = target.replace(/[?#].*$/, '');
  if (!target) return null;
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
}

module.exports = {
  id: 'markdown-broken-links',
  description: 'Disallow relative links and images in Markdown that point to missing files.',
  defaultSeverity: 'error',

  appliesTo: (file) => MARKDOWN_FILE.test(file),

  check(ctx) {
    const dir = path.dirname(ctx.absolutePath);
    const issues = [];
    for (const { line, content } of proseLines(ctx.text)) {
      for (const pattern of PATTERNS) {
        pattern.lastIndex = 0;
        let m;
        while ((m = pattern.exec(content))) {
          const target = localTarget(m[1]);
          if (target === null) continue;
          if (fs.existsSync(path.resolve(dir, target))) continue;
          issues.push({
            line,
            column: m.index + m[0].indexOf(m[1]) + 1,
            message: `Link target "${target}" does not exist.`,
          });
        }
      }
    }
    return issues;
  },

  localTarget,
};
