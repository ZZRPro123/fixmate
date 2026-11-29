# final-newline

Requires every non-empty file to end with exactly one newline.

POSIX tools expect a final newline, and without one, `git diff` shows
"No newline at end of file" and the last line appears changed whenever a line
is added after it. Extra blank lines at the end are reported too.
**Fixable** with `--fix`, which uses the file's own line ending style.

Default severity: `error`

Empty files and files containing only whitespace are ignored.

## Examples

Reported:

```text
last line<EOF>
```

```text
last line
(blank)
(blank)<EOF>
```

Not reported:

```text
last line
<EOF>
```
