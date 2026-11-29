'use strict';

const path = require('node:path');

module.exports = {
  id: 'bom',
  description: 'Disallow a UTF-8 byte order mark (BOM) at the start of files.',
  defaultSeverity: 'error',
  defaultOptions: { allowedExtensions: ['.ps1', '.psm1', '.psd1'] },

  appliesTo(file, options) {
    const ext = path.posix.extname(file).toLowerCase();
    return !options.allowedExtensions.map((e) => e.toLowerCase()).includes(ext);
  },

  check(ctx) {
    if (ctx.text.charCodeAt(0) !== 0xfeff) return [];
    return [{ line: 1, column: 1, message: 'File starts with a UTF-8 byte order mark (BOM).' }];
  },

  fix(ctx) {
    return ctx.text.charCodeAt(0) === 0xfeff ? ctx.text.slice(1) : ctx.text;
  },
};
