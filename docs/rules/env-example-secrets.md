# env-example-secrets

Disallows real-looking secrets in example `.env` files.

Files like `.env.example` are committed so that others know which settings
an app needs. It's easy to copy a real `.env` over one and commit live
credentials. This rule checks each value in:

- `.env.example`, `.env.sample`, `.env.template`, `.env.dist`, `.env.defaults`
- `*.env.example`

It reports values that match a known credential format (AWS access key IDs,
GitHub, Slack and npm tokens, Stripe live keys, Google API keys, `sk-...` API
keys, PEM private keys), and random-looking values stored under names such as
`*_SECRET`, `*_TOKEN`, `*_PASSWORD` or `*_API_KEY`.

Values are never printed in fixmate's output.

Default severity: `error`

Not fixable automatically. Replace the value with a placeholder such as
`your-api-key-here`, and **rotate the secret** if it was real: removing it
from the file doesn't remove it from Git history.

Obvious placeholders are allowed: empty values, `<...>`, `${VAR}`, `xxxx`,
`****`, and values containing words like `your`, `example`, `changeme`,
`placeholder`, `replace` or `dummy`.

This rule is a safety net for one common mistake, not a full secret scanner.
For scanning a whole repository and its history, use a dedicated tool such as
gitleaks or GitHub secret scanning.
