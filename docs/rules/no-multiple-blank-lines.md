# no-multiple-blank-lines

Disallows long runs of consecutive blank lines. Lines containing only spaces
or tabs count as blank. **Fixable** with `--fix`, which keeps the first
`max` blank lines of each run.

Default severity: `warn`

Blank lines at the very end of a file are handled by
[`final-newline`](final-newline.md) instead, so they are not reported twice.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `max` | `2` | The largest number of consecutive blank lines allowed. |
