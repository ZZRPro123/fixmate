'use strict';

const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const { walk, DEFAULT_IGNORES, PathError, toPosix } = require('./walk');
const { createIgnore } = require('./ignore');
const { loadRules } = require('./rules');
const { lintFile, lintBuffer, defaultRuleSet, summarize, count } = require('./engine');
const { getReporter, formats } = require('./reporters');
const { loadConfig, buildRuleSet, ignorePatterns, ConfigError, CONFIG_FILE } = require('./config');
const { unifiedDiff } = require('./diff');
const { plural } = require('./text');

class UsageError extends Error {}

// Each option is declared once here; parsing and --help are driven by this table.
const OPTIONS = [
  { name: 'help', flags: ['-h', '--help'], type: 'boolean', description: 'Show this help' },
  { name: 'version', flags: ['-v', '--version'], type: 'boolean', description: 'Show the version number' },
  { name: 'fix', flags: ['--fix'], type: 'boolean', description: 'Fix problems in place where possible' },
  { name: 'diff', flags: ['--diff'], type: 'boolean', description: 'Show what --fix would change, without writing (exit 1 if anything would)' },
  { name: 'config', flags: ['-c', '--config'], type: 'string', argName: 'file', description: 'Use this config file instead of .fixmate.json' },
  { name: 'format', flags: ['-f', '--format'], type: 'string', argName: 'name', default: 'text', choices: formats, description: `Output format: ${formats.join(', ')} (default: text)` },
  { name: 'stdin', flags: ['--stdin'], type: 'boolean', description: 'Read one file from standard input (with --fix, print the fixed text)' },
  { name: 'stdinFilename', flags: ['--stdin-filename'], type: 'string', argName: 'path', description: 'File name to use for standard input (default: stdin.txt)' },
  { name: 'color', flags: ['--color'], type: 'boolean', default: null, description: 'Force coloured output' },
  { name: 'color', flags: ['--no-color'], type: 'boolean', negate: true, default: null, description: 'Disable coloured output (NO_COLOR is also respected)' },
  { name: 'quiet', flags: ['-q', '--quiet'], type: 'boolean', description: 'Report errors only, not warnings' },
  { name: 'maxWarnings', flags: ['--max-warnings'], type: 'number', argName: 'n', description: 'Exit with code 1 if there are more than n warnings' },
  { name: 'init', flags: ['--init'], type: 'boolean', description: 'Create a starter .fixmate.json in the current directory' },
  { name: 'listRules', flags: ['--list-rules'], type: 'boolean', description: 'List all rules and exit' },
  { name: 'only', flags: ['--rule'], type: 'list', argName: 'id', description: 'Only run these rules (repeat or comma-separate)' },
  { name: 'disable', flags: ['--disable'], type: 'list', argName: 'id', description: 'Turn these rules off (repeat or comma-separate)' },
];

// Applies --rule and --disable on top of the configured rule set.
// A rule named with --rule runs even if the config turned it off.
function selectRules(ruleSetFor, allRules, only, disable) {
  const ids = new Set(allRules.map((r) => r.id));
  for (const id of [...only, ...disable]) {
    if (!ids.has(id)) throw new UsageError(`unknown rule: ${id} (see --list-rules)`);
  }
  if (!only.length && !disable.length) return ruleSetFor;
  return (relPath) => ruleSetFor(relPath).map((entry) => {
    const { id } = entry.rule;
    if (disable.includes(id) || (only.length && !only.includes(id))) return { ...entry, severity: 'off' };
    if (only.includes(id) && entry.severity === 'off') return { ...entry, severity: entry.rule.defaultSeverity || 'error' };
    return entry;
  });
}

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

// Every rule at its default severity, so the file doubles as a list of
// what can be configured.
function starterConfig(rules) {
  const config = {
    $schema: 'https://raw.githubusercontent.com/ZZRPro123/fixmate/main/schema/fixmate.schema.json',
    rules: Object.fromEntries(rules.map((r) => [r.id, r.defaultSeverity || 'error'])),
    ignore: [],
  };
  return `${JSON.stringify(config, null, 2)}\n`;
}

function listRulesText(rules) {
  const width = Math.max(...rules.map((r) => r.id.length)) + 2;
  const lines = rules.map((rule) => {
    const severity = (rule.defaultSeverity || 'error').padEnd(5);
    const fixable = typeof rule.fix === 'function' ? 'fixable' : '       ';
    return `  ${rule.id.padEnd(width)}${severity}  ${fixable}  ${rule.description}`;
  });
  return `${lines.join('\n')}\n\nDocs: https://github.com/ZZRPro123/fixmate/tree/main/docs/rules\n`;
}

function defaultIO() {
  return {
    stdout: (s) => process.stdout.write(s),
    stderr: (s) => process.stderr.write(s),
    cwd: process.cwd(),
    readStdin: () => fs.readFileSync(0),
    isTTY: Boolean(process.stdout.isTTY),
    env: process.env,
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
  if (opts.listRules) {
    io.stdout(listRulesText(loadRules()));
    return 0;
  }
  if (opts.init) {
    const target = path.join(io.cwd, CONFIG_FILE);
    if (fs.existsSync(target)) {
      io.stderr(`fixmate: ${CONFIG_FILE} already exists; not overwriting it\n`);
      return 2;
    }
    fs.writeFileSync(target, starterConfig(loadRules()));
    io.stdout(`Created ${CONFIG_FILE}. Edit it to turn rules off or change their options.\n`);
    return 0;
  }

  const paths = opts.paths.length ? opts.paths : ['.'];
  let files;
  let ruleSet;
  try {
    const { config } = loadConfig(io.cwd, opts.config);
    const rules = loadRules();
    ruleSet = selectRules(buildRuleSet(defaultRuleSet(rules), config), rules, opts.only, opts.disable);
    if (opts.stdin && opts.paths.length) throw new UsageError('--stdin cannot be combined with paths');
    if (opts.stdinFilename && !opts.stdin) throw new UsageError('--stdin-filename needs --stdin');
    if (!opts.stdin) files = walk(io.cwd, paths, { ignore: createIgnore(ignorePatterns(io.cwd, config, DEFAULT_IGNORES)) });
  } catch (err) {
    if (!(err instanceof PathError) && !(err instanceof ConfigError) && !(err instanceof UsageError)) throw err;
    io.stderr(`fixmate: ${err.message}\n`);
    return 2;
  }

  if (opts.stdin) {
    const name = toPosix(opts.stdinFilename || 'stdin.txt');
    const input = io.readStdin();
    const result = lintBuffer(io.cwd, name, input, ruleSet, { fix: opts.fix || opts.diff });
    if (opts.diff) {
      if (result.output !== undefined) io.stdout(unifiedDiff(result.original, result.output, name));
      return result.output !== undefined ? 1 : 0;
    }
    if (opts.fix) {
      // Editors pipe a buffer in and replace it with what comes out, so
      // print only the text; remaining problems go to stderr.
      io.stdout(result.output !== undefined ? result.output : input);
      if (result.issues.length) io.stderr(getReporter('text')([result]));
      return result.errorCount > 0 ? 1 : 0;
    }
    io.stdout(getReporter(opts.format)([result], { color: useColor(opts, io) }));
    return result.errorCount > 0 ? 1 : 0;
  }

  if (opts.diff) {
    let changed = 0;
    for (const file of files) {
      const result = lintFile(io.cwd, file, ruleSet, { fix: true });
      if (result.output === undefined) continue;
      changed++;
      io.stdout(unifiedDiff(result.original, result.output, result.path));
    }
    return changed > 0 ? 1 : 0;
  }

  const results = files.map((file) => lintFile(io.cwd, file, ruleSet, { fix: opts.fix }));
  for (const result of results) {
    if (opts.fix && result.output !== undefined) {
      fs.writeFileSync(path.resolve(io.cwd, result.path), result.output, 'utf8');
    }
  }
  const total = summarize(results);
  io.stdout(getReporter(opts.format)(opts.quiet ? results.map(errorsOnly) : results, { color: useColor(opts, io) }));
  if (total.errorCount > 0) return 1;
  if (opts.maxWarnings !== undefined && total.warningCount > opts.maxWarnings) {
    io.stderr(`fixmate: ${plural(total.warningCount, 'warning')}, more than --max-warnings ${opts.maxWarnings}\n`);
    return 1;
  }
  return 0;
}

// --color / --no-color win; then NO_COLOR and FORCE_COLOR
// (https://no-color.org); otherwise colour only when writing to a terminal.
function useColor(opts, io) {
  if (opts.color !== null) return opts.color;
  const env = io.env || {};
  if (env.NO_COLOR) return false;
  if (env.FORCE_COLOR && env.FORCE_COLOR !== '0') return true;
  return Boolean(io.isTTY);
}

function errorsOnly(result) {
  const issues = result.issues.filter((i) => i.severity === 'error');
  return { ...result, issues, ...count(issues) };
}

module.exports = { main, parseArgs, helpText, UsageError, OPTIONS };
