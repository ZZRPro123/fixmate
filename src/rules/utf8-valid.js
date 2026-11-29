'use strict';

// Returns the offset of the first byte that is not part of a valid UTF-8
// sequence, or -1. Rejects overlong forms, surrogates and code points above
// U+10FFFF, matching what a strict decoder accepts.
function firstInvalidByte(buf) {
  let i = 0;
  while (i < buf.length) {
    const b = buf[i];
    if (b < 0x80) {
      i++;
      continue;
    }
    let need;
    let lo = 0x80;
    let hi = 0xbf;
    if (b >= 0xc2 && b <= 0xdf) need = 1;
    else if (b === 0xe0) { need = 2; lo = 0xa0; }
    else if ((b >= 0xe1 && b <= 0xec) || b === 0xee || b === 0xef) need = 2;
    else if (b === 0xed) { need = 2; hi = 0x9f; }
    else if (b === 0xf0) { need = 3; lo = 0x90; }
    else if (b >= 0xf1 && b <= 0xf3) need = 3;
    else if (b === 0xf4) { need = 3; hi = 0x8f; }
    else return i;

    for (let k = 1; k <= need; k++) {
      const c = buf[i + k];
      const min = k === 1 ? lo : 0x80;
      const max = k === 1 ? hi : 0xbf;
      if (c === undefined || c < min || c > max) return i;
    }
    i += need + 1;
  }
  return -1;
}

function bytePosition(buf, offset) {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < offset; i++) {
    if (buf[i] === 0x0a) {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, column: offset - lineStart + 1 };
}

module.exports = {
  id: 'utf8-valid',
  description: 'Require text files to be valid UTF-8.',
  defaultSeverity: 'error',

  check(ctx) {
    if (ctx.validUtf8) return [];
    const offset = firstInvalidByte(ctx.buffer);
    if (offset < 0) return [];
    const hex = ctx.buffer[offset].toString(16).toUpperCase().padStart(2, '0');
    return [{
      ...bytePosition(ctx.buffer, offset),
      message: `File is not valid UTF-8 (byte 0x${hex}). It may use a legacy encoding such as Latin-1 or Windows-1252.`,
    }];
  },

  firstInvalidByte,
};
