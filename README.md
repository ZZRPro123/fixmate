# fixmate

[![CI](https://github.com/ZZRPro123/fixmate/actions/workflows/ci.yml/badge.svg)](https://github.com/ZZRPro123/fixmate/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A zero-dependency command-line tool that finds, and where it's safe fixes,
the small mistakes that slip into text and config files: trailing spaces,
mixed line endings, broken JSON, duplicate `.env` keys, dead links in docs,
leftover merge conflict markers, invisible Unicode characters and more.

```console
$ npx fixmate
.env.example
  4:1  error  API_KEY looks like a GitHub token. Example files are committed, so use a placeholder and rotate the secret if it was real.  env-example-secrets

README.md
  3:23  error  Link target "docs/setup.md" does not exist.  markdown-broken-links

package.json
  5:3  error  Duplicate key "scripts" (first defined on line 3). Only the last value is kept.  json-duplicate-keys

scripts/deploy.sh
  1:10  error  Expected LF line endings; 3 lines use CRLF.  line-endings
  2:15  error  Trailing whitespace.                         trailing-whitespace

✖ 5 problems (5 errors, 0 warnings)
  2 of them can be fixed with --fix

$ npx fixmate --diff scripts/deploy.sh
--- a/scripts/deploy.sh
+++ b/scripts/deploy.sh
@@ -1,3 +1,3 @@
-#!/bin/sh␍
-echo deploying  ␍
-rsync -a dist/ server:/srv␍
+#!/bin/sh
+echo deploying
+rsync -a dist/ server:/srv
```

- **Zero dependencies.** It installs instantly and runs anywhere Node.js 20+ runs.
- **Safe fixes.** `--fix` only touches what a rule reports, keeps your line
  endings, never rewrites files it can't decode, and `--diff` shows every
  change before you make it.
- **Works with any language.** It checks the files around your code (config,
  docs, `.env`, scripts) that language-specific linters skip.
- **CI-ready.** GitHub annotations, JSON output, a GitHub Action and
  pre-commit hooks are built in.

## Install

```sh
npm install --save-dev fixmate   # or run it once with: npx fixmate
```

To run the latest code straight from GitHub instead:
`npx github:ZZRPro123/fixmate`.

## Usage

```sh
fixmate                 # check the current directory
fixmate src docs        # check some paths
fixmate --fix           # fix what can be fixed, report the rest
fixmate --diff          # preview what --fix would change
fixmate --list-rules    # see every rule
fixmate --init          # create a .fixmate.json listing every rule
```

fixmate skips `.git`, `node_modules` and anything in your `.gitignore`.
It exits with code 0 when there are no errors, 1 when there are errors, and
2 for usage or configuration problems.

<details>
<summary>All options</summary>

```text
  -h, --help               Show this help
  -v, --version            Show the version number
  --fix                    Fix problems in place where possible
  --diff                   Show what --fix would change, without writing (exit 1 if anything would)
  -c, --config <file>      Use this config file instead of .fixmate.json
  -f, --format <name>      Output format: text, json, github (default: text)
  --stdin                  Read one file from standard input (with --fix, print the fixed text)
  --stdin-filename <path>  File name to use for standard input (default: stdin.txt)
  --color                  Force coloured output
  --no-color               Disable coloured output (NO_COLOR is also respected)
  -q, --quiet              Report errors only, not warnings
  --max-warnings <n>       Exit with code 1 if there are more than n warnings
  --init                   Create a starter .fixmate.json in the current directory
  --list-rules             List all rules and exit
  --rule <id>              Only run these rules (repeat or comma-separate)
  --disable <id>           Turn these rules off (repeat or comma-separate)
```

</details>

## Rules

| Rule | Default | Fixable | Checks |
| --- | --- | :---: | --- |
| [`trailing-whitespace`](docs/rules/trailing-whitespace.md) | error | ✓ | Spaces and tabs at the end of lines |
| [`final-newline`](docs/rules/final-newline.md) | error | ✓ | Exactly one newline at the end of each file |
| [`line-endings`](docs/rules/line-endings.md) | error | ✓ | One line ending style (LF by default) per file |
| [`bom`](docs/rules/bom.md) | error | ✓ | UTF-8 byte order marks |
| [`no-multiple-blank-lines`](docs/rules/no-multiple-blank-lines.md) | warn | ✓ | Long runs of blank lines |
| [`utf8-valid`](docs/rules/utf8-valid.md) | error | | Files saved in a legacy encoding |
| [`mixed-indentation`](docs/rules/mixed-indentation.md) | warn | | Tabs and spaces mixed in one file |
| [`irregular-whitespace`](docs/rules/irregular-whitespace.md) | warn | | No-break, zero-width and other invisible spaces |
| [`bidi-control`](docs/rules/bidi-control.md) | error | | Bidirectional control characters ("Trojan Source") |
| [`merge-conflict-markers`](docs/rules/merge-conflict-markers.md) | error | | Leftover `<<<<<<<` / `>>>>>>>` markers |
| [`large-file`](docs/rules/large-file.md) | warn | | Files over a size limit (5 MB) |
| [`json-syntax`](docs/rules/json-syntax.md) | error | | Invalid JSON, with the exact line and column (JSONC-aware) |
| [`json-duplicate-keys`](docs/rules/json-duplicate-keys.md) | error | | The same key twice in a JSON object |
| [`yaml-no-tabs`](docs/rules/yaml-no-tabs.md) | error | | Tabs used for indentation in YAML |
| [`env-syntax`](docs/rules/env-syntax.md) | error | | `.env` lines that parsers read differently |
| [`env-duplicate-keys`](docs/rules/env-duplicate-keys.md) | error | | The same key twice in a `.env` file |
| [`env-example-secrets`](docs/rules/env-example-secrets.md) | error | | Real-looking secrets in `.env.example` and friends |
| [`markdown-broken-links`](docs/rules/markdown-broken-links.md) | error | | Relative links and images pointing to missing files |
| [`markdown-heading-increment`](docs/rules/markdown-heading-increment.md) | warn | | Headings that skip a level |

## Configuration

Add a `.fixmate.json` (or run `fixmate --init`) to turn rules off, change
their severity or options, ignore files, or use different settings for some
files:

```json
{
  "$schema": "https://raw.githubusercontent.com/ZZRPro123/fixmate/main/schema/fixmate.schema.json",
  "rules": {
    "no-multiple-blank-lines": ["warn", { "max": 1 }],
    "large-file": "off"
  },
  "ignore": ["vendor/", "*.min.js"],
  "overrides": [
    { "files": ["*.md"], "rules": { "no-multiple-blank-lines": "off" } }
  ]
}
```

See [docs/configuration.md](docs/configuration.md) for details.

## In CI and before commits

- **GitHub Actions:** `uses: ZZRPro123/fixmate@main` shows problems as
  annotations on pull requests. See [docs/github-action.md](docs/github-action.md).
- **pre-commit:** hooks `fixmate` and `fixmate-fix`. See [docs/pre-commit.md](docs/pre-commit.md).
- **Other CI:** `npx fixmate --format json`. See [docs/output-formats.md](docs/output-formats.md).

## In editors and code

- `fixmate --stdin --fix --stdin-filename <name>` reads a buffer and prints
  the fixed text. See [docs/editor-integration.md](docs/editor-integration.md).
- `require('fixmate')` gives you `lint`, `lintText`, `writeFixes` and
  `format`. See [docs/api.md](docs/api.md).

## Contributing

Bug reports (especially false positives), rule ideas and pull requests are
welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and
[docs/writing-rules.md](docs/writing-rules.md).

## License

[MIT](LICENSE)
