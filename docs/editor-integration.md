# Using fixmate from an editor or script

`--stdin` reads one file from standard input instead of scanning paths. Pass
`--stdin-filename` so fixmate knows which rules apply (for example, JSON rules
only run on `.json` names) and where relative Markdown links start from.

```sh
# Report problems
cat config.json | fixmate --stdin --stdin-filename config.json

# Print the fixed text, e.g. to replace an editor buffer
fixmate --stdin --fix --stdin-filename notes.md < notes.md

# Show what would change
fixmate --stdin --diff --stdin-filename notes.md < notes.md
```

With `--stdin --fix`, standard output contains only the file's text (fixed,
or unchanged if there was nothing to fix), so it can replace the buffer
directly. Problems that couldn't be fixed are printed to standard error, and
the exit code is 1 if any of them are errors.

## Vim / Neovim

Fix the current buffer:

```vim
:%!fixmate --stdin --fix --stdin-filename %
```

## VS Code

Add a task to `.vscode/tasks.json` that checks the whole workspace:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "fixmate",
      "type": "shell",
      "command": "npx fixmate",
      "problemMatcher": []
    }
  ]
}
```
