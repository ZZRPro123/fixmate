'use strict';

const { summarize } = require('../engine');
const { plural } = require('../text');

const SEVERITY_LABEL = { error: 'error', warn: 'warning' };

const ANSI = {
  bold: [1, 22],
  dim: [2, 22],
  underline: [4, 24],
  red: [31, 39],
  yellow: [33, 39],
  green: [32, 39],
};

function painter(enabled) {
  const paint = {};
  for (const [name, [open, close]] of Object.entries(ANSI)) {
    paint[name] = enabled ? (s) => `\u001b[${open}m${s}\u001b[${close}m` : (s) => s;
  }
  return paint;
}

function formatText(results, { color = false } = {}) {
  const c = painter(color);
  const out = [];
  for (const result of results) {
    if (!result.issues.length) continue;
    out.push(c.underline(result.path));
    const rows = result.issues.map((issue) => [
      `${issue.line}:${issue.column}`,
      SEVERITY_LABEL[issue.severity],
      issue.message,
      issue.ruleId,
    ]);
    const widths = [0, 1, 2].map((i) => Math.max(...rows.map((r) => r[i].length)));
    rows.forEach((row, k) => {
      const severity = row[1].padEnd(widths[1]);
      const paintSeverity = result.issues[k].severity === 'error' ? c.red : c.yellow;
      out.push(`  ${c.dim(row[0].padEnd(widths[0]))}  ${paintSeverity(severity)}  ${row[2].padEnd(widths[2])}  ${c.dim(row[3])}`);
    });
    out.push('');
  }

  const total = summarize(results);
  const problems = total.errorCount + total.warningCount;
  if (problems === 0) {
    out.push(c.green(`✔ No problems found in ${plural(total.fileCount, 'file')}.`));
  } else {
    const paint = total.errorCount ? c.red : c.yellow;
    out.push(paint(c.bold(`✖ ${plural(problems, 'problem')} (${plural(total.errorCount, 'error')}, ${plural(total.warningCount, 'warning')})`)));
    if (total.fixableCount > 0) {
      out.push(`  ${total.fixableCount} of them can be fixed with --fix`);
    }
  }
  return `${out.join('\n')}\n`;
}

module.exports = formatText;
