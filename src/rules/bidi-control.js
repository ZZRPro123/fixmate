'use strict';

const { splitLines } = require('../text');

// Bidirectional embedding, override and isolate controls. They can reorder
// how text is *displayed* without changing how it is parsed, which lets
// code look different from what it does ("Trojan Source", CVE-2021-42574).
// LRM/RLM marks (U+200E, U+200F) are not included: they're common and
// harmless in right-to-left text.
const NAMES = {
  0x202a: 'LEFT-TO-RIGHT EMBEDDING',
  0x202b: 'RIGHT-TO-LEFT EMBEDDING',
  0x202c: 'POP DIRECTIONAL FORMATTING',
  0x202d: 'LEFT-TO-RIGHT OVERRIDE',
  0x202e: 'RIGHT-TO-LEFT OVERRIDE',
  0x2066: 'LEFT-TO-RIGHT ISOLATE',
  0x2067: 'RIGHT-TO-LEFT ISOLATE',
  0x2068: 'FIRST STRONG ISOLATE',
  0x2069: 'POP DIRECTIONAL ISOLATE',
};
const PATTERN = /[\u202a-\u202e\u2066-\u2069]/g;
const PROSE = /\.(md|markdown|mdx|txt|rst|adoc|asciidoc)$/i;

module.exports = {
  id: 'bidi-control',
  description: 'Disallow bidirectional control characters that can make code display differently from how it runs.',
  defaultSeverity: 'error',
  defaultOptions: { skipProse: true },

  appliesTo: (file, options) => !(options.skipProse && PROSE.test(file)),

  check(ctx) {
    const issues = [];
    splitLines(ctx.text).forEach(({ content }, i) => {
      PATTERN.lastIndex = 0;
      let m;
      while ((m = PATTERN.exec(content))) {
        const code = m[0].charCodeAt(0);
        issues.push({
          line: i + 1,
          column: m.index + 1,
          message: `Bidirectional control character U+${code.toString(16).toUpperCase()} (${NAMES[code]}) can make code display differently from how it runs.`,
        });
      }
    });
    return issues;
  },
};
