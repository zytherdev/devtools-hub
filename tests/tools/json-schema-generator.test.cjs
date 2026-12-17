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

test('inference can constrain homogeneous primitive arrays to their observed enum values', () => {
  const input = '{"status":["ready","queued","ready"],"flags":[true,false],"mixed":["ready",1]}'
  const schema = JSON.parse(run(input, { inferEnums: 'true' }))
  assert.deepEqual(schema.properties.status.items, { type: 'string', enum: ['queued', 'ready'] })
  assert.deepEqual(schema.properties.flags.items, { type: 'boolean', enum: [false, true] })
  assert.deepEqual(schema.properties.mixed.items.anyOf.map(item => item.type), ['integer', 'string'])

  const defaultSchema = JSON.parse(run(input))
  assert.equal(defaultSchema.properties.status.items.type, 'string')
  assert.equal('enum' in defaultSchema.properties.status.items, false)
  assert.throws(() => run(input, { inferEnums: 'yes' }), /Invalid inferEnums option/)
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

test('validation rejects numeric tokens that JavaScript parsing would round or overflow', () => {
  for (const data of ['9007199254740993', '1e400', '1e-400', '-0']) {
    assert.throws(
      () => run(data, { mode: 'validate', schema: '{"type":"number"}' }),
      /JSON input contains a number that JavaScript would change/,
      data,
    )
  }

  assert.throws(
    () => run('0', { mode: 'validate', schema: '{"const":9007199254740993}' }),
    /JSON Schema contains a number that JavaScript would change/,
  )

  const safeNumbers = '{"integer":9007199254740992,"decimal":0.1,"text":"9007199254740993"}'
  const schema = '{"type":"object","properties":{"integer":{"type":"integer"},"decimal":{"type":"number"},"text":{"type":"string"}}}'
  assert.equal(JSON.parse(run(safeNumbers, { mode: 'validate', schema })).valid, true)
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
