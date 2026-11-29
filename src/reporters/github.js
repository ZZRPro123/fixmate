'use strict';

const { summarize } = require('../engine');
const { plural } = require('../text');

// GitHub Actions workflow commands. Each issue becomes an annotation shown
// on the pull request's "Files changed" tab, next to the line it refers to.
// https://docs.github.com/actions/reference/workflow-commands-for-github-actions

function escapeData(s) {
  return String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

function escapeProperty(s) {
  return escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
}

function formatGithub(results) {
  const out = [];
  for (const result of results) {
    for (const issue of result.issues) {
      const command = issue.severity === 'error' ? 'error' : 'warning';
      const props = [
        `file=${escapeProperty(result.path)}`,
        `line=${issue.line}`,
        `col=${issue.column}`,
        `title=${escapeProperty(`fixmate (${issue.ruleId})`)}`,
      ].join(',');
      out.push(`::${command} ${props}::${escapeData(issue.message)}`);
    }
  }
  const total = summarize(results);
  out.push(`fixmate: ${plural(total.errorCount, 'error')}, ${plural(total.warningCount, 'warning')} in ${plural(total.fileCount, 'file')}`);
  return `${out.join('\n')}\n`;
}

module.exports = formatGithub;
module.exports.escapeData = escapeData;
module.exports.escapeProperty = escapeProperty;
