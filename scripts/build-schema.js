#!/usr/bin/env node
'use strict';

// Generates schema/fixmate.schema.json from the rules, so editors can
// autocomplete and validate .fixmate.json. Run `npm run build:schema` after
// adding a rule or option; a test fails if the file is out of date.

const fs = require('node:fs');
const path = require('node:path');
const { loadRules } = require('../src/rules');

const SCHEMA_URL = 'https://raw.githubusercontent.com/ZZRPro123/fixmate/main/schema/fixmate.schema.json';
const OUT = path.join(__dirname, '..', 'schema', 'fixmate.schema.json');

function optionSchema(value) {
  if (Array.isArray(value)) return { type: 'array', items: { type: 'string' }, default: value };
  if (typeof value === 'number') return { type: 'number', default: value };
  if (typeof value === 'boolean') return { type: 'boolean', default: value };
  return { type: 'string', default: value };
}

function ruleSchema(rule) {
  const options = {
    type: 'object',
    additionalProperties: false,
    properties: Object.fromEntries(Object.entries(rule.defaultOptions || {}).map(([k, v]) => [k, optionSchema(v)])),
  };
  return {
    description: `${rule.description} (default: ${rule.defaultSeverity || 'error'})`,
    oneOf: [
      { $ref: '#/definitions/severity' },
      { type: 'array', items: [{ $ref: '#/definitions/severity' }, options], minItems: 1, maxItems: 2 },
    ],
  };
}

function buildSchema(rules = loadRules()) {
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: SCHEMA_URL,
    title: 'fixmate configuration',
    type: 'object',
    additionalProperties: false,
    definitions: {
      severity: { enum: ['off', 'warn', 'error'] },
      patterns: { type: 'array', items: { type: 'string' } },
      rules: {
        type: 'object',
        additionalProperties: false,
        properties: Object.fromEntries(rules.map((r) => [r.id, ruleSchema(r)])),
      },
    },
    properties: {
      $schema: { type: 'string' },
      rules: { $ref: '#/definitions/rules' },
      ignore: { $ref: '#/definitions/patterns', description: 'gitignore-style patterns for files to skip' },
      gitignore: { type: 'boolean', default: true, description: 'Skip files matched by the root .gitignore' },
      overrides: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['files', 'rules'],
          properties: {
            files: { $ref: '#/definitions/patterns', minItems: 1 },
            rules: { $ref: '#/definitions/rules' },
          },
        },
      },
    },
  };
}

function render() {
  return `${JSON.stringify(buildSchema(), null, 2)}\n`;
}

if (require.main === module) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, render());
  process.stdout.write(`wrote ${path.relative(process.cwd(), OUT)}\n`);
}

module.exports = { buildSchema, render, OUT, SCHEMA_URL };
