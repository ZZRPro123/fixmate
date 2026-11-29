'use strict';

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.ceil(bytes / 1024)} KB`;
}

module.exports = {
  id: 'large-file',
  description: 'Disallow files larger than a size limit, including binary files.',
  defaultSeverity: 'warn',
  defaultOptions: { maxKilobytes: 5120 },
  // Runs on binary and very large files too; it only looks at the size.
  binary: true,

  check(ctx) {
    const { maxKilobytes } = ctx.options;
    if (typeof maxKilobytes !== 'number' || !(maxKilobytes > 0)) {
      throw new Error(`large-file: maxKilobytes must be a positive number, got ${JSON.stringify(maxKilobytes)}`);
    }
    if (ctx.size <= maxKilobytes * 1024) return [];
    return [{
      line: 1,
      column: 1,
      message: `File is ${formatSize(ctx.size)}, over the ${formatSize(maxKilobytes * 1024)} limit. Large files bloat the repository's history permanently; consider Git LFS or a download step.`,
    }];
  },

  formatSize,
};
