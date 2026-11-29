# mixed-indentation

Disallows mixing tabs and spaces for indentation within one file.

Mixed indentation looks fine in one editor and broken in another, and in
Python it can change what code does. The rule finds which style most lines in
the file use and reports the lines that use the other one. It also reports a
space followed by a tab inside indentation, which is almost always an
accident.

Default severity: `warn`

Not fixable automatically, because converting between tabs and spaces needs
to know your tab width.

Lines indented by a single space are ignored, since that is usually alignment
such as the ` * ` in a block comment, not indentation.

`Makefile`, `GNUmakefile`, `*.mk` and Markdown files are skipped: Makefiles
require tabs in recipes and allow spaces elsewhere, and indentation in
Markdown is content.
