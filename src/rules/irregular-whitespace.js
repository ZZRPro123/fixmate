'use strict';

const { splitLines } = require('../text');

const NAMES = {
  0x00a0: 'NO-BREAK SPACE',
  0x1680: 'OGHAM SPACE MARK',
  0x2000: 'EN QUAD',
  0x2001: 'EM QUAD',
  0x2002: 'EN SPACE',
  0x2003: 'EM SPACE',
  0x2004: 'THREE-PER-EM SPACE',
  0x2005: 'FOUR-PER-EM SPACE',
  0x2006: 'SIX-PER-EM SPACE',
  0x2007: 'FIGURE SPACE',
  0x2008: 'PUNCTUATION SPACE',
  0x2009: 'THIN SPACE',
  0x200a: 'HAIR SPACE',
  0x200b: 'ZERO WIDTH SPACE',
  0x2028: 'LINE SEPARATOR',
  0x2029: 'PARAGRAPH SEPARATOR',
  0x202f: 'NARROW NO-BREAK SPACE',
  0x205f: 'MEDIUM MATHEMATICAL SPACE',
  0x2060: 'WORD JOINER',
  0x3000: 'IDEOGRAPHIC SPACE',
  0xfeff: 'ZERO WIDTH NO-BREAK SPACE',
};
const PATTERN = new RegExp(`[${Object.keys(NAMES).map((c) => `\\u${Number(c).toString(16).padStart(4, '0')}`).join('')}]`, 'g');
const PROSE = /\.(md|markdown|mdx|txt|rst|adoc|asciidoc|html?)$/i;

function hex(code) {
  return `U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
}

module.exports = {
  id: 'irregular-whitespace',
  description: 'Disallow invisible or unusual space characters, such as no-break and zero-width spaces.',
  defaultSeverity: 'warn',
  defaultOptions: { skipProse: true },

  appliesTo: (file, options) => !(options.skipProse && PROSE.test(file)),

  check(ctx) {
    const issues = [];
    splitLines(ctx.text).forEach(({ content }, i) => {
      PATTERN.lastIndex = 0;
      let m;
      while ((m = PATTERN.exec(content))) {
        // A BOM at the very start of the file is the bom rule's business.
        if (i === 0 && m.index === 0 && m[0] === '\ufeff') continue;
        const code = m[0].charCodeAt(0);
        issues.push({ line: i + 1, column: m.index + 1, message: `Irregular whitespace ${hex(code)} (${NAMES[code]}).` });
      }
    });
    return issues;
  },
};
