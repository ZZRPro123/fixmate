# json-syntax

Requires `.json` files to be valid JSON, and reports exactly where the first
error is.

`JSON.parse` errors are often vague (`Unexpected token } in JSON at position
1042`). This rule gives the line and column and a plain description of the
usual mistakes: trailing commas, single quotes, unquoted keys, missing commas,
comments, leading zeros, and line breaks inside strings.

Default severity: `error`

Not fixable automatically.

## JSON with comments

Some tools read "JSON with comments" (JSONC), which also allows trailing
commas. Files matching the `jsonc` option, and all `.jsonc` files, are
checked as JSONC. By default this covers:

- `tsconfig.json`, `tsconfig.*.json`, `jsconfig.json`, `jsconfig.*.json`
- everything in `.vscode/` and `.devcontainer/`, and `.devcontainer.json`
- `.eslintrc.json`, `api-extractor.json`, `deno.json`, `biome.json`

## Options

| Option | Default | Description |
| --- | --- | --- |
| `jsonc` | see above | gitignore-style patterns for files to check as JSONC. Setting this replaces the default list. |
