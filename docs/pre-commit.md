# Running fixmate before each commit

## With the pre-commit framework

If you use [pre-commit](https://pre-commit.com/), add this to
`.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/ZZRPro123/fixmate
    rev: main # pin to a release tag or commit SHA
    hooks:
      - id: fixmate        # report problems and block the commit
      # - id: fixmate-fix  # or: fix what can be fixed, then report the rest
```

pre-commit passes only the staged files, so the check stays fast on large
repositories. `.fixmate.json` in the repository root is used as usual.

## With a plain Git hook

Without the framework, save this as `.git/hooks/pre-commit` and make it
executable (`chmod +x .git/hooks/pre-commit`):

```sh
#!/bin/sh
# Check the files staged for this commit.
git diff --cached --name-only --diff-filter=ACM -z | xargs -0 -r npx fixmate
```

`xargs -r` is a GNU extension; on macOS, leave it out.
