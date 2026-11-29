'use strict';

const { summarize } = require('../engine');

// Machine-readable output. The shape is documented in docs/output-formats.md
// and covered by tests, so scripts can rely on it.
function formatJson(results) {
  const report = {
    results: results.map((r) => ({
      path: r.path,
      errorCount: r.errorCount,
      warningCount: r.warningCount,
      fixableCount: r.fixableCount,
      fixed: r.output !== undefined,
      issues: r.issues.map(({ ruleId, severity, line, column, message, fixable }) => ({
        ruleId, severity, line, column, message, fixable,
      })),
    })),
    summary: summarize(results),
  };
  return `${JSON.stringify(report, null, 2)}\n`;
}

module.exports = formatJson;
