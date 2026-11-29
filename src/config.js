'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createIgnore } = require('./ignore');

const CONFIG_FILE = '.fixmate.json';
const SEVERITIES = ['off', 'warn', 'error'];
const TOP_LEVEL_KEYS = ['$schema', 'rules', 'overrides', 'ignore', 'gitignore'];

class ConfigError extends Error {}

// Looks for .fixmate.json in `cwd`, then in each parent directory.
function findConfig(cwd) {
  let dir = path.resolve(cwd);
  for (;;) {
    const candidate = path.join(dir, CONFIG_FILE);
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function readConfig(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') throw new ConfigError(`config file not found: ${file}`);
    throw err;
  }
  try {
    return JSON.parse(raw.replace(/^\ufeff/, ''));
  } catch (err) {
    throw new ConfigError(`${file} is not valid JSON: ${err.message}`);
  }
}

// Loads and validates the config. Returns { config, file }, where file is
// null when no config exists.
function loadConfig(cwd, explicitPath) {
  const file = explicitPath ? path.resolve(cwd, explicitPath) : findConfig(cwd);
  if (!file) return { config: emptyConfig(), file: null };
  const config = readConfig(file);
  validateConfig(config, path.relative(cwd, file) || CONFIG_FILE);
  return { config: { ...emptyConfig(), ...config }, file };
}

function emptyConfig() {
  return { rules: {}, ignore: [], gitignore: true };
}

function readPatternFile(file) {
  try {
    return fs.readFileSync(file, 'utf8').split(/\r?\n/);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Ignore patterns, in order: built-in defaults, the root .gitignore (unless
// "gitignore": false), .fixmateignore, then the config's "ignore" list.
// Later patterns win, so "!pattern" in a later source can re-include a file.
function ignorePatterns(root, config, defaults) {
  return [
    ...defaults,
    ...(config.gitignore === false ? [] : readPatternFile(path.join(root, '.gitignore'))),
    ...readPatternFile(path.join(root, '.fixmateignore')),
    ...(config.ignore || []),
  ];
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateConfig(config, name) {
  if (!isPlainObject(config)) throw new ConfigError(`${name} must contain a JSON object`);
  for (const key of Object.keys(config)) {
    if (!TOP_LEVEL_KEYS.includes(key)) {
      throw new ConfigError(`${name}: unknown key "${key}" (expected one of: ${TOP_LEVEL_KEYS.join(', ')})`);
    }
  }
  if (config.rules !== undefined && !isPlainObject(config.rules)) {
    throw new ConfigError(`${name}: "rules" must be an object`);
  }
  if (config.ignore !== undefined && (!Array.isArray(config.ignore) || !config.ignore.every((p) => typeof p === 'string'))) {
    throw new ConfigError(`${name}: "ignore" must be an array of patterns`);
  }
  if (config.gitignore !== undefined && typeof config.gitignore !== 'boolean') {
    throw new ConfigError(`${name}: "gitignore" must be true or false`);
  }
  if (config.overrides !== undefined) {
    if (!Array.isArray(config.overrides)) throw new ConfigError(`${name}: "overrides" must be an array`);
    config.overrides.forEach((override, i) => {
      const where = `${name}: overrides[${i}]`;
      if (!isPlainObject(override)) throw new ConfigError(`${where} must be an object`);
      for (const key of Object.keys(override)) {
        if (!['files', 'rules'].includes(key)) throw new ConfigError(`${where} has unknown key "${key}"`);
      }
      const { files } = override;
      if (!Array.isArray(files) || !files.length || !files.every((f) => typeof f === 'string')) {
        throw new ConfigError(`${where}.files must be a non-empty array of patterns`);
      }
      if (!isPlainObject(override.rules)) throw new ConfigError(`${where}.rules must be an object`);
    });
  }
}

// Returns a function from a file path to that file's rule-set entries:
// the base entries with "rules" applied, then every matching override in
// order. All settings are validated up front.
function buildRuleSet(baseEntries, config, name = CONFIG_FILE) {
  const base = applyRuleSettings(baseEntries, config.rules, name);
  const overrides = (config.overrides || []).map((override, i) => {
    const where = `${name}: overrides[${i}]`;
    applyRuleSettings(base, override.rules, where);
    return { matcher: createIgnore(override.files), rules: override.rules, where };
  });
  if (!overrides.length) return () => base;

  const cache = new Map();
  return (relPath) => {
    const matched = overrides.filter((o) => o.matcher.ignores(relPath));
    const key = matched.map((o) => o.where).join('|');
    if (!cache.has(key)) {
      cache.set(key, matched.reduce((entries, o) => applyRuleSettings(entries, o.rules, o.where), base));
    }
    return cache.get(key);
  };
}

// Normalizes one rule setting: "warn" or ["warn", { ...options }].
function parseSetting(id, value, where) {
  if (typeof value === 'string') value = [value];
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) {
    throw new ConfigError(`${where}: rule "${id}" must be a severity or [severity, options]`);
  }
  const [severity, options = {}] = value;
  if (!SEVERITIES.includes(severity)) {
    throw new ConfigError(`${where}: rule "${id}" has severity ${JSON.stringify(severity)} (expected ${SEVERITIES.join(', ')})`);
  }
  if (!isPlainObject(options)) throw new ConfigError(`${where}: options for rule "${id}" must be an object`);
  return { severity, options };
}

// Applies rule settings on top of existing rule-set entries and returns new
// entries. Unknown rules and options are errors so typos don't go unnoticed.
function applyRuleSettings(entries, settings = {}, where = CONFIG_FILE) {
  const byId = new Map(entries.map((e) => [e.rule.id, e]));
  for (const id of Object.keys(settings)) {
    if (!byId.has(id)) throw new ConfigError(`${where}: unknown rule "${id}"`);
  }
  return entries.map((entry) => {
    const { rule } = entry;
    if (!(rule.id in settings)) return entry;
    const { severity, options } = parseSetting(rule.id, settings[rule.id], where);
    const known = Object.keys(rule.defaultOptions || {});
    for (const key of Object.keys(options)) {
      if (!known.includes(key)) {
        const hint = known.length ? `known options: ${known.join(', ')}` : 'this rule has no options';
        throw new ConfigError(`${where}: rule "${rule.id}" has no option "${key}" (${hint})`);
      }
    }
    return { rule, severity, options: { ...entry.options, ...options } };
  });
}

module.exports = { validateConfig, emptyConfig, loadConfig, findConfig, applyRuleSettings, buildRuleSet, ignorePatterns, parseSetting, ConfigError, CONFIG_FILE, isPlainObject };
