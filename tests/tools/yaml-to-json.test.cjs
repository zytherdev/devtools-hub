/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/yaml-to-json/definition.ts')
const implementation = require('../../app/tools/yaml-to-json/logic.ts')

test('yaml-to-json follows the per-tool contract', () => {
  assert.equal(tool.id, 'yaml-to-json')
  assert.equal(tool.href, '/yaml-to-json')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/yaml-to-json/logic.ts')

test('YAML to JSON converts nested values with bounded indentation', () => {
  const output = run('app:\n  name: DevTools\nitems:\n  - one\n  - two', { indent: '4' })
  assert.deepEqual(JSON.parse(output), { app: { name: 'DevTools' }, items: ['one', 'two'] })
  assert.throws(() => run('', {}), /paste data/i)
})

test('YAML integer conversion preserves safe values and rejects unsafe precision loss', () => {
  assert.deepEqual(JSON.parse(run('max: 9007199254740991\nquoted: "9007199254740993"', {})), {
    max: 9007199254740991,
    quoted: '9007199254740993',
  })
  assert.throws(() => run('n: 9007199254740993', {}), /outside JavaScript’s safe range/)
  assert.throws(() => run('n: .inf', {}), /non-finite number.*JSON cannot represent/i)
  assert.throws(() => run('n: .nan', {}), /non-finite number.*JSON cannot represent/i)
})

test('recursive aliases and excessive alias expansion fail with actionable errors', () => {
  assert.throws(() => run('node: &node {self: *node}', {}), /recursive alias.*cannot be represented in JSON/i)
  const aliases = Array.from({ length: 51 }, (_, index) => `copy${index}: *base`).join('\n')
  assert.throws(() => run(`base: &base [item]\n${aliases}`, {}), /exceeds the 50 alias limit/i)
})

test('input and indentation limits are validated before conversion', () => {
  assert.throws(() => run('a: 1', { indent: '0' }), /indent must be a whole number from 1 to 8/i)
  assert.throws(() => run('a: 1', { indent: '2.5' }), /indent must be a whole number from 1 to 8/i)
  assert.throws(() => run(`a: ${'x'.repeat(1_000_000)}`, {}), /input exceeds the 1,000,000 character limit/i)
})

test('YAML mapping keys must be strings instead of being silently coerced into JSON keys', () => {
  assert.throws(() => run('settings:\n  7: numeric key', {}), /mapping keys must be strings.*quote non-string keys/i)
  assert.throws(() => run('? [region, code]\n: complex key', {}), /mapping keys must be strings.*quote non-string keys/i)
  assert.deepEqual(JSON.parse(run('settings:\n  "7": quoted key', {})), { settings: { 7: 'quoted key' } })
})
