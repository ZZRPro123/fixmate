'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rule = require('../../src/rules/env-example-secrets');
const { check } = require('../helpers');

// Fake secrets are assembled at runtime so that no secret-shaped string
// appears in the repository (and secret scanners don't flag this file).
const fake = {
  aws: ['AK', 'IA', 'Q7RZ3M9KX2LTW4NB'].join(''),
  github: ['gh', 'p_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join(''),
  stripe: ['sk', '_live_', '4eC39HqLyjWDarjtT1zdp7dc'].join(''),
  pem: ['-----BEGIN', ' RSA PRIVATE ', 'KEY-----'].join(''),
  random: ['q8Zr', '#Lw2!', 'Vn5pXt', '7Kd$Ym'].join(''),
};

test('reports known secret formats without printing them', () => {
  const text = `AWS_ACCESS_KEY_ID=${fake.aws}\nGH=${fake.github}\nSTRIPE=${fake.stripe}\nKEY="${fake.pem}\nabc\n"\n`;
  const issues = check(rule, text, { path: '.env.example' });
  assert.deepEqual(issues.map((i) => i.line), [1, 2, 3, 4]);
  assert.match(issues[0].message, /AWS_ACCESS_KEY_ID looks like an AWS access key ID/);
  assert.match(issues[3].message, /a private key/);
  for (const issue of issues) for (const secret of Object.values(fake)) assert.ok(!issue.message.includes(secret));
});

test('reports random-looking values under secret-like names', () => {
  const issues = check(rule, `SESSION_SECRET=${fake.random}\nGREETING=${fake.random}\n`, { path: '.env.sample' });
  assert.deepEqual(issues.map((i) => i.line), [1]);
});

test('placeholders and ordinary values pass', () => {
  const text = [
    'API_KEY=',
    'API_KEY=your-api-key-here',
    'DB_PASSWORD=changeme',
    'TOKEN=<token>',
    'SECRET=${SECRET}',
    'STRIPE_KEY=sk_test_replace_me',
    'PORT=3000',
    'DATABASE_URL=postgres://localhost:5432/app',
    'JWT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx',
  ].join('\n');
  assert.deepEqual(check(rule, text, { path: '.env.example' }), []);
});

test('only example env files are checked', () => {
  assert.deepEqual(check(rule, `X=${fake.aws}\n`, { path: '.env' }), []);
  assert.equal(check(rule, `X=${fake.aws}\n`, { path: 'config/prod.env.example' }).length, 1);
  assert.equal(check(rule, `X=${fake.aws}\n`, { path: '.env.template' }).length, 1);
});

test('entropy is higher for random strings', () => {
  assert.ok(rule.entropy('aaaaaaaa') < 1);
  assert.ok(rule.entropy(fake.random) > 3.5);
});
