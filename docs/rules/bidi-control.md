# bidi-control

Disallows Unicode bidirectional control characters (U+202A–U+202E and
U+2066–U+2069) outside prose.

These invisible characters change the order in which text is *displayed*
without changing how a compiler or interpreter reads it. An attacker can use
them to make code in a pull request look harmless while it does something
else: the "Trojan Source" attack, CVE-2021-42574. They almost never belong in
source code or config files.

Default severity: `error`

Not fixable automatically: if one shows up unexpectedly, review the change by
hand.

Plain right-to-left text (Arabic, Hebrew, Persian, ...) and the left-to-right
and right-to-left marks U+200E and U+200F are not reported.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `skipProse` | `true` | Skip prose files (`.md`, `.mdx`, `.txt`, `.rst`, `.adoc`), where these characters can be used legitimately for mixed-direction text. |
