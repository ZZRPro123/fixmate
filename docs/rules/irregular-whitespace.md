# irregular-whitespace

Disallows invisible or unusual space characters, such as no-break spaces
(U+00A0) and zero-width spaces (U+200B).

These usually arrive by copying from a web page, a PDF or a chat app. They
look exactly like a normal space, or like nothing at all, but they aren't one:
a no-break space in a shell command or YAML file is part of a word, so
commands fail with baffling errors, and a zero-width space inside an
identifier makes two names that look identical different.

Default severity: `warn`

Not fixable automatically, since a few uses are intentional (for example a
deliberate no-break space inside a string).

Reported characters: U+00A0, U+1680, U+2000–U+200B, U+2028, U+2029, U+202F,
U+205F, U+2060, U+3000, and U+FEFF anywhere except at the start of a file
(see [`bom`](bom.md)). The zero-width joiner and non-joiner (U+200D, U+200C),
which are needed for emoji sequences and some scripts such as Persian, are
not reported.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `skipProse` | `true` | Skip prose files (`.md`, `.mdx`, `.txt`, `.rst`, `.adoc`, `.html`), where typographic spaces can be deliberate. |
