'use strict';

const { summarize } = require('../engine');
const { plural } = require('../text');

const SEVERITY_LABEL = { error: 'error', warn: 'warning' };

function formatText(results) {
  const out = [];
  for (const result of results) {
    if (!result.issues.length) continue;
    out.push(result.path);
    const rows = result.issues.map((issue) => [
      `${issue.line}:${issue.column}`,
      SEVERITY_LABEL[issue.severity],
      issue.message,
      issue.ruleId,
    ]);
    const widths = [0, 1, 2].map((i) => Math.max(...rows.map((r) => r[i].length)));
    for (const row of rows) {
      out.push(`  ${row[0].padEnd(widths[0])}  ${row[1].padEnd(widths[1])}  ${row[2].padEnd(widths[2])}  ${row[3]}`);
    }
    out.push('');
  }

  const total = summarize(results);
  const problems = total.errorCount + total.warningCount;
  if (problems === 0) {
    out.push(`✔ No problems found in ${plural(total.fileCount, 'file')}.`);
  } else {
    out.push(`✖ ${plural(problems, 'problem')} (${plural(total.errorCount, 'error')}, ${plural(total.warningCount, 'warning')})`);
    if (total.fixableCount > 0) {
      out.push(`  ${total.fixableCount} of them can be fixed with --fix`);
    }
  }
  return `${out.join('\n')}\n`;
}

module.exports = formatText;
