# Changelog

All notable changes to fixmate are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions
follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-11-29

First release.

### Rules

- Whitespace and encoding: `trailing-whitespace`, `final-newline`,
  `line-endings`, `bom`, `no-multiple-blank-lines` (all fixable),
  `utf8-valid`, `mixed-indentation`, `irregular-whitespace`
- Safety: `bidi-control`, `merge-conflict-markers`, `large-file`,
  `env-example-secrets`
- JSON: `json-syntax` (JSONC-aware, with exact positions),
  `json-duplicate-keys`
- YAML: `yaml-no-tabs`
- `.env` files: `env-syntax`, `env-duplicate-keys`
- Markdown: `markdown-broken-links`, `markdown-heading-increment`

### Features

- `--fix` repairs problems in place; binary and non-UTF-8 files are never
  rewritten
- `--diff` previews fixes as a unified diff
- `.fixmate.json` configuration with per-rule severity and options,
  per-file `overrides`, and a JSON schema for editor autocompletion
- Respects `.gitignore`, `.fixmateignore` and an `ignore` list
- Output formats: `text` (coloured on terminals), `json`, `github`
- `--rule`, `--disable`, `--quiet`, `--max-warnings`, `--list-rules`, `--init`
- `--stdin` and `--stdin-filename` for editors and scripts
- JavaScript API: `lint`, `lintText`, `writeFixes`, `format`, `rules`
- GitHub Action (`uses: ZZRPro123/fixmate@v0.1.0`) and pre-commit hooks

[Unreleased]: https://github.com/ZZRPro123/fixmate/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ZZRPro123/fixmate/releases/tag/v0.1.0
