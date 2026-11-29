# Contributing to fixmate

Thanks for helping! Bug reports, rule ideas, docs fixes and code are all
welcome.

## Reporting a bug or false positive

Open an issue with:

- the fixmate version (`fixmate --version`) and Node.js version (`node --version`)
- the smallest file that shows the problem (or the bytes, for encoding issues)
- the command you ran, what you expected, and what happened

False positives (fixmate complaining about something that's fine) are
treated as bugs. A rule that cries wolf gets turned off, so fixing them is a
priority.

## Setting up

You need Node.js 20 or newer. There are no dependencies to install.

```sh
git clone https://github.com/ZZRPro123/fixmate
cd fixmate
npm test                 # run the tests
node bin/fixmate.js      # run fixmate on itself
```

## Project layout

| Path | What's there |
| --- | --- |
| `bin/fixmate.js` | Command-line entry point |
| `src/cli.js` | Argument parsing and the command-line flow |
| `src/engine.js` | Reads files, runs rules, applies fixes |
| `src/rules/` | One file per rule, loaded automatically |
| `src/reporters/` | Output formats (`text`, `json`, `github`) |
| `src/config.js` | `.fixmate.json` loading, validation and overrides |
| `src/json.js`, `src/env.js`, `src/markdown.js` | Small parsers shared by rules |
| `docs/rules/` | One page per rule |
| `schema/` | JSON schema for `.fixmate.json` (generated) |

## Adding a rule

See [docs/writing-rules.md](docs/writing-rules.md) for how a rule works. A
new rule needs:

1. `src/rules/<id>.js`
2. `test/rules/<id>.test.js`, covering what it reports, what it must *not*
   report, and its fix if it has one
3. `docs/rules/<id>.md`, explaining why the problem matters
4. `npm run build:schema` to update the JSON schema
5. a row in the rules table in `README.md`

The test suite fails if a rule is missing its docs page or test file, or if
the schema is out of date.

## Guidelines

- **No runtime dependencies.** fixmate should install instantly and run
  anywhere Node.js does.
- **Fixes must be safe.** A fix should only change what the rule reports,
  keep line endings it didn't touch, and give the same result when run twice.
  If a fix can't be made safe, make the rule report-only.
- **Prefer missing a problem to inventing one.** Skip cases where the rule
  can't be sure.
- **Messages say what's wrong and why it matters**, in plain words.
- Run `npm test` and `node bin/fixmate.js` before opening a pull request.
  CI runs both on Linux, macOS and Windows.

## Pull requests

Keep each pull request to one change, and describe what it does and why.
Link the issue it fixes, if there is one.

By contributing, you agree that your contributions are licensed under the
project's [MIT License](LICENSE).
