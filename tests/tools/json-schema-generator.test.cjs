/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/json-schema-generator/definition.ts')
const { run } = require('../../app/tools/json-schema-generator/logic.ts')

test('json-schema-generator exposes inference and validation in the catalog', () => {
  assert.equal(tool.id, 'json-schema-generator')
  assert.equal(tool.href, '/json-schema-generator')
  assert.equal(tool.status, 'implemented')
  assert.match(tool.description, /validate JSON/i)
  assert.equal(tool.defaultOptions.mode, 'infer')
})

test('inference creates properties, types, and validated options', () => {
  const schema = JSON.parse(run('{"name":"Ada","active":true}', { title: 'Person', required: 'observed' }))
  assert.equal(schema.title, 'Person')
  assert.equal(schema.type, 'object')
  assert.deepEqual(schema.required, ['active', 'name'])
  assert.equal(schema.properties.name.type, 'string')
  assert.equal(schema.properties.active.type, 'boolean')
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema')
  assert.throws(() => run('{"x":1}', { unknown: 'value' }), /Unknown option/)
})

test('validation accepts conforming data and reports a useful first error', () => {
  const schema = JSON.stringify({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    required: ['name'],
    properties: { name: { type: 'string', minLength: 2 }, age: { type: 'integer', minimum: 0 } },
    additionalProperties: false,
  })
  const valid = JSON.parse(run('{"name":"Ada","age":37}', { mode: 'validate', schema }))
  assert.deepEqual(valid, { mode: 'validate', valid: true, errors: [] })

  const invalid = JSON.parse(run('{"name":"A","extra":true}', { mode: 'validate', schema }))
  assert.equal(invalid.mode, 'validate')
  assert.equal(invalid.valid, false)
  assert.equal(invalid.errors.length, 1)
  assert.equal(typeof invalid.errors[0].keyword, 'string')
  assert.equal(typeof invalid.errors[0].instancePath, 'string')
})

test('validation supports Draft 7 and standard format checks', () => {
  const draft7 = JSON.stringify({
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'string',
    format: 'date-time',
  })
  assert.equal(JSON.parse(run('"2025-01-01T00:00:00Z"', { mode: 'validate', schema: draft7 })).valid, true)
  assert.equal(JSON.parse(run('"not a date"', { mode: 'validate', schema: draft7 })).valid, false)
})

test('validation rejects malformed schemas, malformed data, and unresolved external references', () => {
  assert.throws(() => run('{"x":1}', { mode: 'validate' }), /schema option/)
  assert.throws(() => run('{', { mode: 'validate', schema: '{"type":"object"}' }), /Invalid JSON input/)
  assert.throws(() => run('{}', { mode: 'validate', schema: '{' }), /Invalid JSON schema/)
  assert.throws(() => run('{}', { mode: 'validate', schema: '{"$ref":"https://example.invalid/schema.json"}' }), /Invalid or unsupported JSON Schema/)
})

test('inference and validation enforce depth and option limits', () => {
  const deep = '['.repeat(102) + '0' + ']'.repeat(102)
  assert.throws(() => run(deep), /nesting exceeds/)
  assert.throws(() => run('{}', { mode: 'validate', schema: 'x'.repeat(250_001) }), /250,000-character limit/)
  assert.throws(() => run('{"x":1}', { mode: 'unknown' }), /Unsupported mode/)
})
