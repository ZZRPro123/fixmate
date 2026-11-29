# Output formats

Choose a format with `--format <name>` (or `-f <name>`).

To preview fixes instead of listing problems, use `--diff`. It prints a
unified diff of what `--fix` would change, writes nothing, and exits with
code 1 if any file would change. Carriage returns are shown as `␍` so that
line-ending changes are visible.

## text (default)

Human-readable output, grouped by file:

```text
src/app.js
  3:14  error    Trailing whitespace.             trailing-whitespace
  9:1   warning  Indented with tabs, but most...  mixed-indentation

✖ 2 problems (1 error, 1 warning)
  1 of them can be fixed with --fix
```

## json

A single JSON object, for scripts and other tools. Every scanned file is
listed, including files without problems.

```json
{
  "results": [
    {
      "path": "src/app.js",
      "errorCount": 1,
      "warningCount": 0,
      "fixableCount": 1,
      "fixed": false,
      "issues": [
        {
          "ruleId": "trailing-whitespace",
          "severity": "error",
          "line": 3,
          "column": 14,
          "message": "Trailing whitespace.",
          "fixable": true
        }
      ]
    }
  ],
  "summary": { "fileCount": 1, "errorCount": 1, "warningCount": 0, "fixableCount": 1 }
}
```

- `path` uses `/` separators and is relative to the current directory.
- `severity` is `"error"` or `"warn"`.
- `line` and `column` start at 1.
- `fixed` is `true` when `--fix` changed the file. `issues` then lists only
  problems that remain.

## github

[Workflow commands](https://docs.github.com/actions/reference/workflow-commands-for-github-actions)
for GitHub Actions. Each problem becomes an annotation that GitHub shows on
the pull request, next to the line it refers to. Errors become `::error`,
warnings become `::warning`.

```yaml
- run: npx fixmate --format github
```

```text
::error file=src/app.js,line=3,col=14,title=fixmate (trailing-whitespace)::Trailing whitespace.
fixmate: 1 error, 0 warnings in 12 files
```
