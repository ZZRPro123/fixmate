# line-endings

Requires one line ending style throughout a file: LF (`\n`) by default.

Mixed line endings make diffs noisy and confuse some tools; shell scripts with
CRLF endings fail on Linux with errors like `$'\r': command not found`.
**Fixable** with `--fix`.

Default severity: `error`

The rule reports one issue per file, at the first line with an unexpected
ending, with a count of how many lines are affected.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `style` | `"lf"` | `"lf"`, `"crlf"`, or `"consistent"` (match the first line ending found in each file). |
| `windowsScriptsUseCrlf` | `true` | Expect CRLF in `.bat` and `.cmd` files, which `cmd.exe` can misread with LF endings. Ignored when `style` is `"consistent"`. |
