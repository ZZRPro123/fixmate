# Writing a rule

A rule is a file in `src/rules/` that exports an object. fixmate loads every
file in that folder automatically.

```js
'use strict';

const { splitLines, joinLines } = require('../text');

module.exports = {
  // Required
  id: 'no-todo',                          // kebab-case, same as the file name
  description: 'Disallow TODO comments.', // one sentence, shown by --list-rules
  check(ctx) {
    const issues = [];
    splitLines(ctx.text).forEach((line, i) => {
      const col = line.content.indexOf('TODO');
      if (col !== -1) issues.push({ line: i + 1, column: col + 1, message: 'TODO comment.' });
    });
    return issues;
  },

  // Optional
  defaultSeverity: 'warn',                  // 'error' (default) or 'warn'
  defaultOptions: { ignoreTests: true },    // every option needs a default
  appliesTo(file, options) {                // skip files the rule doesn't understand
    return !(options.ignoreTests && file.startsWith('test/'));
  },
  fix(ctx) {                                // return the whole fixed text
    return ctx.text;
  },
  binary: false,                            // true to also run on binary and huge files
};
```

## The context object

`check(ctx)` and `fix(ctx)` receive:

| Field | Description |
| --- | --- |
| `path` | Path relative to the project root, with `/` separators. |
| `absolutePath` | Absolute path, for rules that look at other files. |
| `text` | File contents as a string. A BOM is kept as `\uFEFF`. `null` for binary files. |
| `buffer` | Raw bytes. `null` for files too large to read. |
| `size` | Size in bytes. |
| `binary` | `true` for binary files (and files too large to read). |
| `validUtf8` | `false` if the file isn't valid UTF-8. |
| `options` | The rule's options: defaults merged with the user's config. |

## Reporting issues

`check` returns an array of `{ line, column, message }`. Lines and columns
start at 1. Columns count UTF-16 code units, like editors and `String#indexOf`.

Write messages that say what is wrong and, where it isn't obvious, why it
matters. Don't include secrets or long file contents in messages.

## Fixes

`fix(ctx)` is only called when `check` found something, and returns the
complete new text. fixmate re-runs all fixable rules until the text stops
changing, so a fix doesn't need to handle what other rules handle.

A fix must:

- change only what the rule reports
- keep each line's own line ending unless line endings are the point (use
  `splitLines` and `joinLines` from `src/text.js`)
- give the same output when run on its own output

Files that are binary or not valid UTF-8 are never passed to `fix`.

## Helpers

- `src/text.js`: `splitLines`, `joinLines`, `positionAt` (offset to line and
  column), `detectEol`, `plural`
- `src/json.js`: `parseJson`, with error positions and duplicate keys
- `src/env.js`: `parseEnv`, `isEnvFile`
- `src/markdown.js`: `proseLines`, which yields Markdown lines outside code
  blocks and front matter
- `src/ignore.js`: `createIgnore`, for gitignore-style patterns in options

## Testing

`test/helpers.js` has `check(rule, text, { path, options })` and
`fix(rule, text, settings)` for testing a rule without touching the disk, and
`tempDir(files)` and `run(argv, cwd)` for end-to-end tests. Test the cases the
rule must not report as carefully as the ones it must.
