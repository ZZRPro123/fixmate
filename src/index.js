'use strict';

// Programmatic API. See docs/api.md.

const fs = require('node:fs');
const path = require('node:path');
const { loadRules } = require('./rules');
const { loadConfig, validateConfig, emptyConfig, buildRuleSet, ignorePatterns, ConfigError } = require('./config');
const { lintFile, lintBuffer, defaultRuleSet, summarize } = require('./engine');
const { walk, DEFAULT_IGNORES, PathError, toPosix } = require('./walk');
const { createIgnore } = require('./ignore');
const { getReporter } = require('./reporters');
const { unifiedDiff } = require('./diff');

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// Resolves the configuration: an explicit `config` object wins, then
// `configFile`, then .fixmate.json found from `cwd`.
function setup({ cwd = process.cwd(), config, configFile } = {}) {
  let resolved;
  if (config !== undefined) {
    if (!isPlainObject(config)) throw new ConfigError('config must be an object');
    validateConfig(config, 'config');
    resolved = { ...emptyConfig(), ...config };
  } else {
    resolved = loadConfig(cwd, configFile).config;
  }
  const ruleSet = buildRuleSet(defaultRuleSet(loadRules()), resolved, configFile || 'config');
  return { cwd, config: resolved, ruleSet };
}

/**
 * Lints files on disk. Nothing is written: with `fix: true`, each changed
 * result carries the fixed text in `output`; pass the results to
 * `writeFixes` to save them.
 */
function lint({ cwd = process.cwd(), paths = ['.'], fix = false, config, configFile } = {}) {
  const env = setup({ cwd, config, configFile });
  const ignore = createIgnore(ignorePatterns(cwd, env.config, DEFAULT_IGNORES));
  const files = walk(cwd, paths, { ignore });
  const results = files.map((file) => lintFile(cwd, file, env.ruleSet, { fix }));
  return { results, summary: summarize(results) };
}

/** Lints a string as if it were the file `filename`. */
function lintText(text, { filename = 'input.txt', cwd = process.cwd(), fix = false, config, configFile } = {}) {
  const env = setup({ cwd, config, configFile });
  return lintBuffer(cwd, toPosix(filename), Buffer.from(text, 'utf8'), env.ruleSet, { fix });
}

/** Writes the fixed text of every result that has one. Returns the paths written. */
function writeFixes(results, { cwd = process.cwd() } = {}) {
  const written = [];
  for (const result of results) {
    if (result.output === undefined) continue;
    fs.writeFileSync(path.resolve(cwd, result.path), result.output, 'utf8');
    written.push(result.path);
  }
  return written;
}

/** Formats results as text, json or github output. */
function format(results, name = 'text', options = {}) {
  return getReporter(name)(results, options);
}

module.exports = {
  lint,
  lintText,
  writeFixes,
  format,
  unifiedDiff,
  rules: () => loadRules().map(({ id, description, defaultSeverity, defaultOptions, fix }) => ({
    id,
    description,
    defaultSeverity: defaultSeverity || 'error',
    defaultOptions: { ...(defaultOptions || {}) },
    fixable: typeof fix === 'function',
  })),
  ConfigError,
  PathError,
};
