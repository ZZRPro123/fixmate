# env-duplicate-keys

Disallows defining the same key twice in a `.env` file.

Only one of the values is used (usually the last one), so the other
definition is silently ignored. Someone who edits the ignored line sees no
effect and has no idea why.

Default severity: `error`

Not fixable automatically. Commented-out lines and text inside multi-line
quoted values are not counted. Keys are case sensitive.
