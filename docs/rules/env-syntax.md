# env-syntax

Requires `.env` files to use `KEY=VALUE` lines that every dotenv parser
understands.

Different tools read `.env` files slightly differently: the `dotenv` npm
package, Docker Compose, `docker --env-file`, Python's `python-dotenv` and
shell `source` all disagree on edge cases. This rule flags the lines most
likely to be read differently, or not at all:

- lines that aren't `KEY=VALUE`, a comment or blank
- missing or invalid keys (keys must start with a letter or `_`)
- quoted values that are never closed, or have text after the closing quote
- spaces around `=` (`KEY = value`), which `docker --env-file` reads as part
  of the key and value

Default severity: `error`

Not fixable automatically.

Files checked: `.env`, `.env.*` (such as `.env.local` and `.env.example`) and
`*.env`. `.envrc`, a shell script used by direnv, is not checked.
