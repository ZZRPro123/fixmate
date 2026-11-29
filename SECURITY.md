# Security policy

## Supported versions

Security fixes are made in the latest released version.

## Reporting a vulnerability

Please don't open a public issue for security problems. Instead, report them
privately through GitHub's
[private vulnerability reporting](https://github.com/ZZRPro123/fixmate/security/advisories/new).

Include what you found, how to reproduce it, and what an attacker could do
with it. You should get a reply within a week.

Things that count as security issues include:

- `--fix` writing outside the files it was asked to check, or following
  links out of the project
- crafted files that make fixmate hang, crash or use unbounded memory
- secrets appearing in fixmate's output (for example from
  `env-example-secrets`)
- a way to make `bidi-control` miss characters it should report
