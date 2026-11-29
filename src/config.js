'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CONFIG_FILE = '.fixmate.json';
const SEVERITIES = ['off', 'warn', 'error'];
const TOP_LEVEL_KEYS = ['$schema', 'rules'];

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
    return JSON.parse(raw.replace(/^﻿/, ''));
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
  return { rules: {} };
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

module.exports = { loadConfig, findConfig, applyRuleSettings, parseSetting, ConfigError, CONFIG_FILE, isPlainObject };
