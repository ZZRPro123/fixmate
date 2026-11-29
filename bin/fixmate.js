#!/usr/bin/env node
'use strict';

const { main } = require('../src/cli');

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  process.stderr.write(`fixmate: ${err.message}\n`);
  process.exitCode = 2;
}
