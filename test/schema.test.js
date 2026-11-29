'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { render, buildSchema, OUT } = require('../scripts/build-schema');
const { loadRules } = require('../src/rules');

test('schema/fixmate.schema.json is up to date (run npm run build:schema)', () => {
  assert.equal(fs.readFileSync(OUT, 'utf8'), render());
});

test('the schema describes every rule and its options', () => {
  const schema = buildSchema();
  const props = schema.definitions.rules.properties;
  assert.deepEqual(Object.keys(props), loadRules().map((r) => r.id));
  const options = props['line-endings'].oneOf[1].items[1].properties;
  assert.deepEqual(options.style, { type: 'string', default: 'lf' });
  assert.deepEqual(options.windowsScriptsUseCrlf, { type: 'boolean', default: true });
});
