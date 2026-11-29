'use strict';

const path = require('node:path');
const { splitLines } = require('../text');

// Makefiles need tabs for recipes and spaces elsewhere; Markdown uses
// indentation for content, not structure.
const SKIP_NAMES = /^(makefile|gnumakefile)$/i;
const SKIP_EXT = /\.(mk|md|markdown|mdx)$/i;

module.exports = {
  id: 'mixed-indentation',
  description: 'Disallow mixing tabs and spaces for indentation within a file.',
  defaultSeverity: 'warn',

  appliesTo(file) {
    const base = path.posix.basename(file);
    return !SKIP_NAMES.test(base) && !SKIP_EXT.test(base);
  },

  check(ctx) {
    const issues = [];
    const tabLines = [];
    const spaceLines = [];
    splitLines(ctx.text).forEach((line, i) => {
      const match = /^[ \t]+/.exec(line.content);
      if (!match || line.content.trim() === '') return;
      const indent = match[0];
      const spaceTab = indent.indexOf(' \t');
      if (spaceTab !== -1) {
        issues.push({ line: i + 1, column: spaceTab + 1, message: 'Space followed by a tab in indentation.' });
      }
      // A single leading space is usually alignment (e.g. " * " in a block
      // comment), so only two or more spaces count as space indentation.
      if (indent[0] === '\t') tabLines.push(i + 1);
      else if (indent.startsWith('  ')) spaceLines.push(i + 1);
    });

    if (tabLines.length && spaceLines.length) {
      const tabsWin = tabLines.length > spaceLines.length
        || (tabLines.length === spaceLines.length && tabLines[0] < spaceLines[0]);
      const [minority, used, majority] = tabsWin
        ? [spaceLines, 'spaces', 'tabs']
        : [tabLines, 'tabs', 'spaces'];
      for (const line of minority) {
        issues.push({ line, column: 1, message: `Indented with ${used}, but most of this file uses ${majority}.` });
      }
    }
    return issues;
  },
};
