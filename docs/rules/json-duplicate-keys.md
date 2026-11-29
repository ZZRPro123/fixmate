# json-duplicate-keys

Disallows the same key twice in one JSON object.

JSON parsers don't complain about duplicate keys: they silently keep the last
value. A second `"scripts"` block in `package.json`, for example, quietly
replaces the first, and the settings in the first one are lost.

Default severity: `error`

Not fixable automatically, since only you know which value is right.

## Example

Reported:

```json
{
  "scripts": { "build": "tsc" },
  "name": "app",
  "scripts": { "test": "node --test" }
}
```

## Options

| Option | Default | Description |
| --- | --- | --- |
| `jsonc` | same as [`json-syntax`](json-syntax.md) | Files to parse as JSON with comments. |
