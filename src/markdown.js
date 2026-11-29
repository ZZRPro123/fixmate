'use strict';

const { splitLines } = require('./text');

const MARKDOWN_FILE = /\.(md|markdown|mdx)$/i;

// Yields { content, line } for each Markdown line that is not inside a
// fenced code block or YAML front matter, with inline code spans blanked
// out (replaced by spaces, so columns stay correct).
function proseLines(text) {
  const lines = splitLines(text);
  const out = [];
  let fence = null;
  let i = 0;

  if (lines[0] && lines[0].content === '---') {
    const end = lines.findIndex((l, k) => k > 0 && (l.content === '---' || l.content === '...'));
    if (end !== -1) i = end + 1;
  }

  for (; i < lines.length; i++) {
    const { content } = lines[i];
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(content);
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length && content.trim() === open[1].trim()) fence = null;
      continue;
    }
    if (open) {
      fence = open[1];
      continue;
    }
    out.push({
      line: i + 1,
      content: content.replace(/(`+)(?:(?!\1)[\s\S])*?\1/g, (m) => ' '.repeat(m.length)),
    });
  }
  return out;
}

module.exports = { proseLines, MARKDOWN_FILE };
