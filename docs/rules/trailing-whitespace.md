# trailing-whitespace

Disallows spaces and tabs at the end of lines.

Trailing whitespace is invisible in most editors, but it shows up as noise in
diffs and code review. **Fixable** with `--fix`.

Default severity: `error`

## Examples

`·` marks a space.

Reported:

```text
const x = 1;··
```

Not reported:

```text
const x = 1;
```

## Options

| Option | Default | Description |
| --- | --- | --- |
| `allowMarkdownHardBreaks` | `true` | In `.md`, `.markdown` and `.mdx` files, allow exactly two trailing spaces after text, which Markdown treats as a line break. |
