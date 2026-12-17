/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/toml-json-converter/definition.ts')
const implementation = require('../../app/tools/toml-json-converter/logic.ts')

test('toml-json-converter follows the per-tool contract', () => {
  assert.equal(tool.id, 'toml-json-converter')
  assert.equal(tool.href, '/toml-json-converter')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/toml-json-converter/logic.ts')

test('TOML/JSON converter supports both directions', () => {
  const json = run('[server]\nhost = "localhost"\nport = 8080\n', { direction: 'toml-to-json', indent: '2' })
  assert.deepEqual(JSON.parse(json), { server: { host: 'localhost', port: 8080 } })
  const toml = run('{"server":{"host":"localhost","port":8080}}', { direction: 'json-to-toml' })
  assert.match(toml, /host\s*=\s*"localhost"/)
  assert.throws(() => run('[]', { direction: 'json-to-toml' }), /root object/i)
})

test('TOML temporal values keep local date and time semantics in JSON', () => {
  const json = run([
    'offset = 2020-01-02T03:04:05+02:00',
    'localDateTime = 2020-01-02T03:04:05',
    'localDate = 2020-01-02',
    'localTime = 03:04:05.120',
  ].join('\n'), { direction: 'toml-to-json' })

  assert.deepEqual(JSON.parse(json), {
    offset: '2020-01-02T01:04:05.000Z',
    localDateTime: '2020-01-02T03:04:05.000',
    localDate: '2020-01-02',
    localTime: '03:04:05.120',
  })
})

test('TOML special floats are rejected instead of silently becoming JSON null', () => {
  for (const value of ['inf', '-inf', 'nan', '+nan']) {
    assert.throws(
      () => run(`value = ${value}`, { direction: 'toml-to-json' }),
      /non-finite float.*cannot be represented in JSON/i,
      `expected ${value} to be rejected rather than serialized as null`,
    )
  }
})

test('TOML/JSON converter rejects excessive nesting with a controlled error', () => {
  const depth = 101
  const nestedJson = `${'{"nested":'.repeat(depth)}0${'}'.repeat(depth)}`
  const nestedToml = `value = ${'['.repeat(depth)}0${']'.repeat(depth)}`

  assert.throws(
    () => run(nestedJson, { direction: 'json-to-toml' }),
    /nesting exceeds the maximum depth of 100/i,
  )
  assert.throws(
    () => run(nestedToml, { direction: 'toml-to-json' }),
    /nesting exceeds the maximum depth of 100/i,
  )
})
