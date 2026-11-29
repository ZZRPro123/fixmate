# merge-conflict-markers

Disallows unresolved Git merge conflict markers: the `<<<<<<<`, `|||||||`,
`=======` and `>>>>>>>` lines Git writes into a file when a merge conflicts.

Committing these breaks builds, or worse, ships both versions of the code to
users in files that aren't compiled, such as config or docs.

Default severity: `error`

Not fixable automatically: only a person can decide which side of a conflict
to keep.

A line of exactly seven `=` characters is only reported inside a conflict,
since outside one it is usually a Markdown or reStructuredText heading
underline.
