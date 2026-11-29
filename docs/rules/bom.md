# bom

Disallows a UTF-8 byte order mark (BOM) at the start of files.

A BOM is three invisible bytes (`EF BB BF`) some Windows editors add. It
breaks shebang lines (`#!/bin/sh`), makes `JSON.parse` fail in some tools,
and shows up as stray characters when files are concatenated.
**Fixable** with `--fix`.

Default severity: `error`

## Options

| Option | Default | Description |
| --- | --- | --- |
| `allowedExtensions` | `[".ps1", ".psm1", ".psd1"]` | File extensions where a BOM is allowed. Windows PowerShell 5.1 needs one to read non-ASCII characters in scripts correctly. |
