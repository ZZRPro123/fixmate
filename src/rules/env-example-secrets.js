'use strict';

const path = require('node:path');
const { parseEnv } = require('../env');

// Example env files are meant to be committed, so a real secret in one is
// a leak. Values are never included in messages.
const EXAMPLE_FILE = /^\.env\.(example|sample|template|dist|defaults)$|\.env\.example$/i;

const KNOWN_FORMATS = [
  ['an AWS access key ID', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/],
  ['a Slack token', /\bxox[abposr]-[A-Za-z0-9-]{10,}/],
  ['a Stripe live key', /\b[rs]k_live_[A-Za-z0-9]{20,}/],
  ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}/],
  ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['an API key (sk-...)', /\bsk-[A-Za-z0-9_-]{32,}/],
  ['a private key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
];

const SECRET_NAME = /SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|API_?KEY|ACCESS_KEY|CREDENTIAL/i;
const PLACEHOLDER = /^(?:<.*>|\$\{.*\}|\$[A-Z_]+|x+|\*+|\.+|-+)$|your|example|change.?me|placeholder|replace|dummy|sample|fake|todo|xxx|\.\.\.|redacted|insert|here/i;

// Shannon entropy in bits per character.
function entropy(s) {
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) || 0) + 1);
  let bits = 0;
  for (const n of counts.values()) {
    const p = n / s.length;
    bits -= p * Math.log2(p);
  }
  return bits;
}

function looksRandom(value) {
  if (value.length < 16 || /\s/.test(value)) return false;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(value)).length;
  return classes >= 3 && entropy(value) >= 3.5;
}

function classify(key, value) {
  if (!value || PLACEHOLDER.test(value)) return null;
  for (const [what, re] of KNOWN_FORMATS) if (re.test(value)) return what;
  if (SECRET_NAME.test(key) && looksRandom(value)) return 'a real secret';
  return null;
}

module.exports = {
  id: 'env-example-secrets',
  description: 'Disallow real-looking secrets in example .env files that get committed.',
  defaultSeverity: 'error',

  appliesTo: (file) => EXAMPLE_FILE.test(path.posix.basename(file)),

  check(ctx) {
    const issues = [];
    for (const entry of parseEnv(ctx.text).entries) {
      const what = classify(entry.key, entry.value);
      if (!what) continue;
      issues.push({
        line: entry.line,
        column: entry.column,
        message: `${entry.key} looks like ${what}. Example files are committed, so use a placeholder and rotate the secret if it was real.`,
      });
    }
    return issues;
  },

  classify,
  entropy,
};
