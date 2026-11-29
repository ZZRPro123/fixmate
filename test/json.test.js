'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseJson } = require('../src/json');

const ok = (text, opts) => assert.equal(parseJson(text, opts).error, null, text);
const err = (text, message, index, opts) => {
  const { error } = parseJson(text, opts);
  assert.ok(error, `expected an error for ${JSON.stringify(text)}`);
  assert.match(error.message, message);
  if (index !== undefined) assert.equal(error.index, index);
};

test('accepts everything JSON.parse accepts', () => {
  for (const text of [
    '{}', '[]', '0', '-0.5e+10', '"a\\u00e9\\n"', 'true', 'null',
    '{"a":[1,2,{"b":null}],"c":"d"}', ' \n\t{ "a" : 1 }\r\n', '\ufeff{}',
  ]) {
    ok(text);
    assert.doesNotThrow(() => JSON.parse(text.replace(/^\ufeff/, '')));
  }
});

test('rejects what JSON.parse rejects, with a position', () => {
  err('{"a":1,}', /Trailing comma/, 6);
  err('[1,2,]', /Trailing comma/, 4);
  err("{'a':1}", /Property names must use double quotes/, 1);
  err('{a:1}', /Expected a property name/, 1);
  err('{"a":1 "b":2}', /Missing comma before """/, 7);
  err('{"a" 1}', /Expected ":"/, 5);
  err('[01]', /Invalid number/, 1);
  err('[.5]', /expected a value/, 1);
  err('[NaN]', /Unexpected "N"/, 1);
  err('"abc', /Unterminated string/, 0);
  err('"a\nb"', /Line break inside a string/, 2);
  err('"\\x"', /Invalid escape/, 1);
  err('{} {}', /after the end/, 3);
  err('', /end of file/, 0);
  err('{"a":1', /end of file/);
  err('// hi\n{}', /Comments are not allowed/, 0);
});

test('every error case also fails JSON.parse', () => {
  for (const text of ['{"a":1,}', '[01]', '{} {}', '"\\x"', "{'a':1}"]) {
    assert.throws(() => JSON.parse(text));
  }
});

test('JSONC mode allows comments and trailing commas', () => {
  const opts = { comments: true, trailingCommas: true };
  ok('// settings\n{\n  /* block */ "a": [1, 2,],\n  "b": 1, // end\n}\n', opts);
  err('{ /* never closed }', /Unterminated block comment/, undefined, opts);
});

test('duplicate keys are recorded per object', () => {
  const { error, duplicates } = parseJson('{"a":1,"b":{"a":2},"a":3}');
  assert.equal(error, null);
  assert.deepEqual(duplicates, [{ key: 'a', index: 19, firstIndex: 1 }]);
});

test('keys are compared after decoding escapes', () => {
  assert.equal(parseJson('{"é":1,"\\u00e9":2}').duplicates.length, 1);
});

test('very deep nesting is an error, not a crash', () => {
  err('['.repeat(5000) + ']'.repeat(5000), /Nesting is too deep/);
});
