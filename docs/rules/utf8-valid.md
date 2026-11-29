# utf8-valid

Requires text files to be valid UTF-8.

Files saved in a legacy encoding such as Latin-1 or Windows-1252 show up as
garbled text (`cafÃ©`, `caf�`) in editors, browsers and on GitHub. The rule
reports the line, column and value of the first invalid byte.

Default severity: `error`

Not fixable automatically: fixmate can't know which encoding the file was
saved in. Re-save the file as UTF-8 in your editor, or convert it with
`iconv -f WINDOWS-1252 -t UTF-8 file > file.new`.

While a file is not valid UTF-8, `--fix` leaves it completely untouched, so
other rules can't corrupt it.

Binary files (those containing NUL bytes, which includes UTF-16 text) are
skipped.
