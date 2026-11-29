# JavaScript API

fixmate can be used from code as well as from the command line.

```js
const fixmate = require('fixmate');

// Check a project
const { results, summary } = fixmate.lint({ cwd: '/path/to/project' });
if (summary.errorCount > 0) console.log(fixmate.format(results));

// Fix a project
const { results: fixed } = fixmate.lint({ cwd: '/path/to/project', fix: true });
fixmate.writeFixes(fixed, { cwd: '/path/to/project' });

// Check a string, as if it were a file with that name
const result = fixmate.lintText('{"a": 1,}\n', { filename: 'data.json' });
console.log(result.issues);
```

## `lint(options)`

Scans files and returns `{ results, summary }`. Nothing is written to disk.

| Option | Default | Description |
| --- | --- | --- |
| `cwd` | `process.cwd()` | Project root. Paths, ignore files and the config are resolved from here. |
| `paths` | `['.']` | Files and directories to scan, relative to `cwd`. |
| `fix` | `false` | Compute fixes. Each changed result gets `output` (the fixed text) and `original`. |
| `config` | — | A config object (same format as `.fixmate.json`). Overrides any config file. |
| `configFile` | — | Path to a config file to use instead of `.fixmate.json`. |

Each result has `path`, `issues`, `errorCount`, `warningCount` and
`fixableCount`. Each issue has `ruleId`, `severity` (`"error"` or `"warn"`),
`line`, `column` (both 1-based), `message` and `fixable`.

## `lintText(text, options)`

Lints a string and returns one result. Options are `filename` (default
`input.txt`; decides which rules apply), `cwd`, `fix`, `config` and
`configFile`.

## `writeFixes(results, { cwd })`

Writes `output` for every result that has one. Returns the paths written.

## `format(results, name, options)`

Formats results as `text` (default), `json` or `github`. For `text`, pass
`{ color: true }` for ANSI colours.

## `rules()`

Lists the available rules with `id`, `description`, `defaultSeverity`,
`defaultOptions` and `fixable`.

## `unifiedDiff(before, after, filename)`

Returns a unified diff between two strings, as printed by `--diff`.

## Errors

Invalid configuration throws `fixmate.ConfigError`. A path that doesn't exist
throws `fixmate.PathError`.
