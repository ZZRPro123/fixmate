'use strict';

const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const { walk, DEFAULT_IGNORES, PathError } = require('./walk');
const { createIgnore } = require('./ignore');
const { loadRules } = require('./rules');
const { lintFile, defaultRuleSet, summarize } = require('./engine');
const { getReporter } = require('./reporters');
const { loadConfig, applyRuleSettings, ConfigError } = require('./config');

class UsageError extends Error {}

// Each option is declared once here; parsing and --help are driven by this table.
const OPTIONS = [
  { name: 'help', flags: ['-h', '--help'], type: 'boolean', description: 'Show this help' },
  { name: 'version', flags: ['-v', '--version'], type: 'boolean', description: 'Show the version number' },
  { name: 'fix', flags: ['--fix'], type: 'boolean', description: 'Fix problems in place where possible' },
  { name: 'config', flags: ['-c', '--config'], type: 'string', argName: 'file', description: 'Use this config file instead of .fixmate.json' },
];

function defaultFor(option) {
  if (option.default !== undefined) return option.default;
  if (option.type === 'boolean') return false;
  if (option.type === 'list') return [];
  return undefined;
}

function parseArgs(argv) {
  const byFlag = new Map();
  for (const option of OPTIONS) for (const flag of option.flags) byFlag.set(flag, option);

  const opts = { paths: [] };
  for (const option of OPTIONS) opts[option.name] = defaultFor(option);

  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inlineValue;
    if (arg === '--') {
      opts.paths.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith('--') && arg.includes('=')) {
      inlineValue = arg.slice(arg.indexOf('=') + 1);
      arg = arg.slice(0, arg.indexOf('='));
    }
    if (!arg.startsWith('-') || arg === '-') {
      opts.paths.push(arg);
      continue;
    }
    const option = byFlag.get(arg);
    if (!option) throw new UsageError(`unknown option: ${arg}`);

    if (option.type === 'boolean') {
      if (inlineValue !== undefined) throw new UsageError(`option ${arg} does not take a value`);
      opts[option.name] = !option.negate;
      continue;
    }

    const value = inlineValue !== undefined ? inlineValue : argv[++i];
    if (value === undefined) throw new UsageError(`option ${arg} needs a value`);

    if (option.type === 'number') {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 0) throw new UsageError(`option ${arg} needs a whole number, got "${value}"`);
      opts[option.name] = n;
    } else if (option.type === 'list') {
      opts[option.name].push(...value.split(',').map((v) => v.trim()).filter(Boolean));
    } else {
      if (option.choices && !option.choices.includes(value)) {
        throw new UsageError(`option ${arg} must be one of: ${option.choices.join(', ')}`);
      }
      opts[option.name] = value;
    }
  }
  return opts;
}

function helpText() {
  const rows = OPTIONS.map((option) => {
    const arg = option.type === 'boolean' ? '' : ` <${option.argName || 'value'}>`;
    return [`  ${option.flags.join(', ')}${arg}`, option.description];
  });
  const width = Math.max(...rows.map((r) => r[0].length)) + 2;
  return [
    'Usage: fixmate [options] [paths...]',
    '',
    'Find and fix small, common mistakes in text and config files.',
    'Paths default to the current directory.',
    '',
    'Options:',
    ...rows.map(([left, right]) => left.padEnd(width) + right),
    '',
  ].join('\n');
}

function defaultIO() {
  return {
    stdout: (s) => process.stdout.write(s),
    stderr: (s) => process.stderr.write(s),
    cwd: process.cwd(),
  };
}

function main(argv, io = defaultIO()) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    io.stderr(`fixmate: ${err.message}\nRun "fixmate --help" for usage.\n`);
    return 2;
  }

  if (opts.help) {
    io.stdout(helpText());
    return 0;
  }
  if (opts.version) {
    io.stdout(`${pkg.version}\n`);
    return 0;
  }

  const paths = opts.paths.length ? opts.paths : ['.'];
  let files;
  let ruleSet;
  try {
    const { config } = loadConfig(io.cwd, opts.config);
    ruleSet = applyRuleSettings(defaultRuleSet(loadRules()), config.rules);
    files = walk(io.cwd, paths, { ignore: createIgnore(DEFAULT_IGNORES) });
  } catch (err) {
    if (!(err instanceof PathError) && !(err instanceof ConfigError)) throw err;
    io.stderr(`fixmate: ${err.message}\n`);
    return 2;
  }

  const results = files.map((file) => lintFile(io.cwd, file, ruleSet, { fix: opts.fix }));
  for (const result of results) {
    if (opts.fix && result.output !== undefined) {
      fs.writeFileSync(path.resolve(io.cwd, result.path), result.output, 'utf8');
    }
  }
  io.stdout(getReporter('text')(results));
  return summarize(results).errorCount > 0 ? 1 : 0;
}

module.exports = { main, parseArgs, helpText, UsageError, OPTIONS };
