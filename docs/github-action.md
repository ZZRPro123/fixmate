# GitHub Action

fixmate ships as a GitHub Action. Problems appear as annotations on the
lines they refer to in a pull request's "Files changed" tab, and the job
fails if there are errors.

```yaml
name: fixmate
on: [push, pull_request]

permissions:
  contents: read

jobs:
  fixmate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: ZZRPro123/fixmate@main
```

Pin to a release tag or commit SHA instead of `main` once you depend on it.

## Inputs

| Input | Default | Description |
| --- | --- | --- |
| `args` | `""` | Extra command-line arguments, such as `--max-warnings 0`, `--disable large-file`, or paths to check. |
| `working-directory` | `.` | Directory to run in. Configuration and ignore files are read from here. |

```yaml
      - uses: ZZRPro123/fixmate@main
        with:
          args: --max-warnings 0 src docs
```

The action has no dependencies and runs with the Node.js that GitHub-hosted
runners already provide (Node 20 or newer is required). On self-hosted
runners, add `actions/setup-node` first if Node isn't installed.

## Without the action

The same result, using npm:

```yaml
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npx fixmate --format github
```
