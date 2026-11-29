# yaml-no-tabs

Disallows tabs for indentation in `.yml` and `.yaml` files.

The YAML spec forbids tabs in indentation, but the resulting errors are
often confusing ("found character that cannot start any token"), and some
editors insert tabs without showing them. This rule points at the exact line.

Default severity: `error`

Not fixable automatically, because the right number of spaces depends on the
surrounding structure.

Only lines that *start* with a tab are reported. A tab after leading spaces
can be legitimate content inside a block scalar (`|` or `>`), so it is left
alone. Blank lines and comment lines are ignored.
