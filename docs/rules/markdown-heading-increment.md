# markdown-heading-increment

Requires Markdown headings to go down one level at a time: an `h3` must
follow an `h2` (or another `h3`), not jump straight from an `h1`.

Screen reader users navigate documents by heading level, and a skipped level
suggests a missing section. Skipped levels also break generated tables of
contents.

Default severity: `warn`

Not fixable automatically, because the right level depends on what you meant.

Going back up any number of levels is fine (`###` followed by `#`). The first
heading in a file may be at any level. Both `# ATX` headings and setext
headings (text underlined with `===` or `---`) are recognised; code blocks
and front matter are ignored.
