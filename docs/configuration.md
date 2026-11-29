# Configuration

fixmate works without any configuration. To change its behaviour, add a
`.fixmate.json` file to your project. fixmate looks for it in the current
directory and then in each parent directory. Use `--config <file>` to point at
a different file.

```json
{
  "rules": {
    "final-newline": "off",
    "mixed-indentation": "error",
    "no-multiple-blank-lines": ["warn", { "max": 1 }],
    "line-endings": ["error", { "style": "crlf" }]
  }
}
```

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
