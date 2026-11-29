'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseEnv, isEnvFile } = require('../src/env');

test('recognises .env files', () => {
  for (const f of ['.env', '.env.local', 'app/.env.example', 'docker.env']) assert.ok(isEnvFile(f), f);
  for (const f of ['.envrc', 'environment.js', 'env.json', '.env-cmdrc']) assert.ok(!isEnvFile(f), f);
});

test('parses the common dotenv dialect', () => {
  const text = [
    '# comment',
    '',
    'PLAIN=value # trailing comment',
    'export EXPORTED=1',
    'EMPTY=',
    'DOUBLE="has # hash and \\" quote"',
    "SINGLE='it''s'",
    'MULTI="line one',
    'line two"',
    '  INDENTED=yes',
  ].join('\n');
  const { entries, errors } = parseEnv(text);
  assert.deepEqual(errors.map((e) => e.line), [7]);
  assert.deepEqual(entries.map((e) => [e.key, e.value, e.line]), [
    ['PLAIN', 'value', 3],
    ['EXPORTED', '1', 4],
    ['EMPTY', '', 5],
    ['DOUBLE', 'has # hash and \\" quote', 6],
    ['SINGLE', 'it', 7],
    ['MULTI', 'line one\nline two', 8],
    ['INDENTED', 'yes', 10],
  ]);
});

test('reports malformed lines', () => {
  const { errors } = parseEnv('JUST_A_WORD\n=nokey\n1BAD=x\nOPEN="never closed\nMORE=1\n');
  assert.deepEqual(errors.map((e) => [e.line, e.message]), [
    [1, 'Expected KEY=VALUE.'],
    [2, 'Missing key before "=".'],
    [3, 'Invalid key "1BAD".'],
    [4, 'Unterminated " quoted value.'],
  ]);
});

test('detects spaces around the equals sign', () => {
  const { entries } = parseEnv('A = 1\nB= 2\nC =3\nD=4\nE=\n');
  assert.deepEqual(entries.map((e) => e.spaceAroundEquals), [true, true, true, false, false]);
});
