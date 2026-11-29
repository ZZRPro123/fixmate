'use strict';

const { parseJson } = require('../json');
const { positionAt } = require('../text');
const { createIgnore } = require('../ignore');

// Files that are JSON with comments (JSONC) by convention.
const JSONC_DEFAULTS = [
  '*.jsonc',
  'tsconfig.json',
  'tsconfig.*.json',
  'jsconfig.json',
  'jsconfig.*.json',
  '.vscode/',
  '.devcontainer/',
  '.devcontainer.json',
  '.eslintrc.json',
  'api-extractor.json',
  'deno.json',
  'biome.json',
];

const matchers = new WeakMap();
function isJsonc(file, options) {
  if (!matchers.has(options)) matchers.set(options, createIgnore(options.jsonc));
  return matchers.get(options).ignores(file);
}

function parseFor(ctx) {
  const jsonc = isJsonc(ctx.path, ctx.options);
  return parseJson(ctx.text, { comments: jsonc, trailingCommas: jsonc });
}

module.exports = {
  id: 'json-syntax',
  description: 'Require .json files to be valid JSON, with exact error positions.',
  defaultSeverity: 'error',
  defaultOptions: { jsonc: JSONC_DEFAULTS },

  appliesTo: (file) => /\.jsonc?$/i.test(file),

  check(ctx) {
    const { error } = parseFor(ctx);
    if (!error) return [];
    return [{ ...positionAt(ctx.text, error.index), message: `Invalid JSON: ${error.message}` }];
  },

  parseFor,
};
