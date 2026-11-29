# large-file

Disallows files larger than a size limit, 5 MB by default. Binary files are
checked too.

Once a large file is committed, it stays in the repository's history for
good, so every clone downloads it, even after it is deleted. GitHub warns
about files over 50 MB and rejects files over 100 MB. Catching a stray video,
dataset or build artifact before it is committed is much easier than
rewriting history afterwards.

Default severity: `warn`

Not fixable automatically. Move the file out of the repository, add it to
`.gitignore`, or use [Git LFS](https://git-lfs.com/) for large assets that
belong with the code.

fixmate never reads files bigger than 32 MB into memory; this rule only needs
their size.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `maxKilobytes` | `5120` | The largest allowed size in kilobytes (1 KB = 1024 bytes). |

To allow one big file, ignore it or use an override:

```json
{
  "overrides": [{ "files": ["package-lock.json"], "rules": { "large-file": "off" } }]
}
```
