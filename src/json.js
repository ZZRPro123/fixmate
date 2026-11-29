'use strict';

// A small JSON parser used for checking, not for producing values. Unlike
// JSON.parse it reports where an error is (as a character offset), gives
// clearer messages for common mistakes, records duplicate object keys, and
// can optionally accept comments and trailing commas (JSONC, as used by
// tsconfig.json and VS Code settings).

const MAX_DEPTH = 1000;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

class JsonSyntaxError extends Error {
  constructor(message, index) {
    super(message);
    this.index = index;
  }
}

function parseJson(text, { comments = false, trailingCommas = false } = {}) {
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const duplicates = [];

  const fail = (message, at = i) => {
    throw new JsonSyntaxError(message, at);
  };
  const describe = (at) => (at >= text.length ? 'end of file' : `"${text[at]}"`);

  function skip() {
    for (;;) {
      const ch = text[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        i++;
      } else if (ch === '/' && text[i + 1] === '/' && comments) {
        while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++;
      } else if (ch === '/' && text[i + 1] === '*' && comments) {
        const end = text.indexOf('*/', i + 2);
        if (end === -1) fail('Unterminated block comment.');
        i = end + 2;
      } else if (ch === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
        fail('Comments are not allowed in JSON.');
      } else {
        return;
      }
    }
  }

  function string() {
    const start = i;
    i++;
    for (;;) {
      const ch = text[i];
      if (ch === undefined) fail('Unterminated string.', start);
      if (ch === '"') {
        i++;
        return JSON.parse(text.slice(start, i));
      }
      if (ch === '\n' || ch === '\r') fail('Line break inside a string (use \\n instead).');
      if (ch < ' ') fail('Unescaped control character in a string.');
      if (ch === '\\') {
        const next = text[i + 1];
        if (next === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('Invalid \\u escape in a string.');
          i += 6;
        } else if (next !== undefined && '"\\/bfnrt'.includes(next)) {
          i += 2;
        } else {
          fail(`Invalid escape sequence "\\${next || ''}" in a string.`);
        }
      } else {
        i++;
      }
    }
  }

  function number() {
    const start = i;
    NUMBER.lastIndex = i;
    const match = NUMBER.exec(text);
    if (!match || /[\w.+-]/.test(text[start + match[0].length] || '')) fail('Invalid number.', start);
    i += match[0].length;
  }

  function literal() {
    for (const word of ['true', 'false', 'null']) {
      if (text.startsWith(word, i) && !/\w/.test(text[i + word.length] || '')) {
        i += word.length;
        return;
      }
    }
    fail(`Unexpected ${describe(i)}; expected a value.`);
  }

  function container(depth, close, member) {
    if (depth > MAX_DEPTH) fail('Nesting is too deep.');
    i++;
    skip();
    if (text[i] === close) {
      i++;
      return;
    }
    for (;;) {
      member(depth);
      skip();
      if (text[i] === ',') {
        const comma = i;
        i++;
        skip();
        if (text[i] === close) {
          if (!trailingCommas) fail('Trailing comma is not allowed in JSON.', comma);
          i++;
          return;
        }
        continue;
      }
      if (text[i] === close) {
        i++;
        return;
      }
      if (i < text.length && text[i] !== '}' && text[i] !== ']') fail(`Missing comma before ${describe(i)}.`);
      fail(`Expected "," or "${close}" but found ${describe(i)}.`);
    }
  }

  function object(depth) {
    const keys = new Map();
    container(depth, '}', () => {
      skip();
      if (text[i] === "'") fail('Property names must use double quotes.');
      if (text[i] !== '"') fail(`Expected a property name in double quotes but found ${describe(i)}.`);
      const keyStart = i;
      const key = string();
      if (keys.has(key)) duplicates.push({ key, index: keyStart, firstIndex: keys.get(key) });
      else keys.set(key, keyStart);
      skip();
      if (text[i] !== ':') fail(`Expected ":" after property name but found ${describe(i)}.`);
      i++;
      value(depth + 1);
    });
  }

  function value(depth) {
    skip();
    const ch = text[i];
    if (ch === '{') object(depth);
    else if (ch === '[') container(depth, ']', () => value(depth + 1));
    else if (ch === '"') string();
    else if (ch === "'") fail('Strings must use double quotes.');
    else if (ch === '-' || (ch >= '0' && ch <= '9')) number();
    else literal();
  }

  try {
    value(0);
    skip();
    if (i < text.length) fail(`Unexpected ${describe(i)} after the end of the JSON value.`);
    return { error: null, duplicates };
  } catch (err) {
    if (err instanceof JsonSyntaxError) return { error: { message: err.message, index: err.index }, duplicates };
    if (err instanceof RangeError) return { error: { message: 'Nesting is too deep.', index: i }, duplicates };
    throw err;
  }
}

module.exports = { parseJson };
