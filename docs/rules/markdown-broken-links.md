# markdown-broken-links

Disallows relative links and images in Markdown files that point to files
that don't exist.

Moving or renaming a file silently breaks every README and doc that links to
it. This rule resolves each relative link from the Markdown file's own folder
and checks that the target exists on disk.

Default severity: `error`

Not fixable automatically.

## What is checked

- inline links and images: `[text](path)`, `![alt](path)`, `[text](<path with spaces>)`
- reference definitions: `[id]: path`
- HTML in Markdown: `<a href="...">`, `<img src="...">`, `<source src="...">`

`#anchors` and `?queries` are removed before checking, and `%20`-style
escapes are decoded.

## What is skipped

- URLs with a scheme (`https:`, `mailto:`, `data:`, ...)
- in-page anchors (`#section`)
- links starting with `/`, whose meaning depends on where the site is hosted
- template syntax (`{{ ... }}`, `{% ... %}`)
- fenced code blocks, inline code and YAML front matter

Whether the anchor exists inside the target file is not checked.
