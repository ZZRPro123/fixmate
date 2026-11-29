# Configuration

fixmate works without any configuration. To change its behaviour, add a
`.fixmate.json` file to your project. fixmate looks for it in the current
directory and then in each parent directory. Use `--config <file>` to point at
a different file.

Run `fixmate --init` to create a starter file that lists every rule.

```json
{
  "$schema": "https://raw.githubusercontent.com/ZZRPro123/fixmate/main/schema/fixmate.schema.json",
  "rules": {
    "final-newline": "off",
    "mixed-indentation": "error",
    "no-multiple-blank-lines": ["warn", { "max": 1 }],
    "line-endings": ["error", { "style": "crlf" }]
  }
}
```

The `$schema` line is optional. With it, editors such as VS Code autocomplete
rule names and options and underline mistakes as you type.

## Ignoring files

fixmate always skips `.git`, `.hg`, `.svn` and `node_modules`. It also
skips, in this order:

1. Anything matched by the `.gitignore` in the current directory (set
   `"gitignore": false` to turn this off).
2. Anything matched by a `.fixmateignore` file in the current directory,
   which uses the same syntax as `.gitignore`.
3. Anything matched by the `ignore` list in `.fixmate.json`.

```json
{
  "ignore": ["vendor/", "*.min.js", "!vendor/our-patches/"]
}
```

Later patterns win, so a `!pattern` in a later source re-includes a file an
earlier source ignored. Files you name explicitly on the command line are
always checked.

## Rules

Each entry in `rules` is either a severity or `[severity, options]`:

| Severity | Meaning |
| --- | --- |
| `"off"` | Don't run the rule. |
| `"warn"` | Report problems, but don't fail (exit code stays 0). |
| `"error"` | Report problems and exit with code 1. |

Options are merged with the rule's defaults, so you only need to list the
ones you change. Each rule's options are documented in
[`docs/rules/`](rules/).

Unknown rule names, unknown options and invalid severities are reported as
errors (exit code 2), so a typo can't silently disable a check.

## Overrides

`overrides` changes rule settings for some files only. Each override has
`files`, a list of gitignore-style patterns, and `rules`, in the same format
as above. Overrides are applied in order on top of the top-level `rules`, so
later ones win.

```json
{
  "rules": {
    "no-multiple-blank-lines": ["warn", { "max": 1 }]
  },
  "overrides": [
    {
      "files": ["*.md"],
      "rules": { "no-multiple-blank-lines": "off" }
    },
    {
      "files": ["generated/", "*.snap"],
      "rules": { "trailing-whitespace": "off", "final-newline": "off" }
    }
  ]
}
```

Patterns follow `.gitignore` rules: `*.md` matches at any depth,
`generated/` matches a directory and everything in it, and a pattern
containing `/`, such as `docs/**/*.md`, is relative to the project root.
