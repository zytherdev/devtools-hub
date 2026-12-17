/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const TOML = require('@iarna/toml')
const { tool } = require('../../app/tools/toml-formatter/definition.ts')
const implementation = require('../../app/tools/toml-formatter/logic.ts')

const { run } = implementation

test('toml-formatter follows the per-tool contract', () => {
  assert.equal(tool.id, 'toml-formatter')
  assert.equal(tool.href, '/toml-formatter')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => run('', {}), /planned but not implemented/i)
})

test('TOML Formatter parses and serializes data', () => {
  const output = run('[service]\nname = "hub"\nport = 3000\n', {})
  assert.match(output, /\[service\]/)
  assert.match(output, /port\s*=\s*3_?000/)
  assert.throws(() => run('name = [', {}))
})

test('preserves full-line, inline, and multiline-array comments while formatting', () => {
  const source = [
    '# service configuration',
    '[service]',
    '# public endpoint name',
    'name = "api" # stable identifier',
    'ports = [',
    '  80, # plain HTTP',
    '  443,',
    ']',
    '# ownership metadata',
    '[owner] # owner table',
    'name = "Ada"',
  ].join('\n')

  const output = run(source, {})
  for (const comment of [
    '# service configuration',
    '# public endpoint name',
    '# stable identifier',
    '# plain HTTP',
    '# ownership metadata',
    '# owner table',
  ]) {
    assert.equal(output.split(comment).length - 1, 1, `${comment} should appear exactly once`)
  }
  assert.deepEqual(TOML.parse(output), TOML.parse(source), 'comment restoration must not change parsed data')
})

test('rejects integers that @iarna/toml would silently wrap outside signed 64-bit range', () => {
  for (const literal of [
    '9223372036854775808',
    '-9223372036854775809',
    '0xFFFFFFFFFFFFFFFF',
    '0o1777777777777777777777',
    '0b1111111111111111111111111111111111111111111111111111111111111111',
    '[9223372036854775808]',
  ]) {
    assert.throws(() => run(`value = ${literal}`, {}), /signed 64-bit range/i, literal)
  }

  assert.match(run('value = 9223372036854775807', {}), /9_223_372_036_854_775_807/)
  assert.match(run('value = -9223372036854775808', {}), /-9_223_372_036_854_775_808/)
})

test('does not mistake strings, comments, or numeric keys for integer values', () => {
  const output = run([
    '"9223372036854775808" = "quoted key is safe"',
    '12345678901234567890 = "numeric key is safe"',
    '[12345678901234567891]',
    'value = "large-looking text: 9223372036854775808"',
    '# value = 9223372036854775808',
    'inline = { 9223372036854775808 = "also a key" }',
  ].join('\n'), {})
  assert.match(output, /quoted key is safe/)
  assert.match(output, /numeric key is safe/)
  assert.match(output, /large-looking text/)
})

test('refuses TOML fractional seconds that would be truncated to milliseconds', () => {
  assert.throws(() => run('created = 2024-01-01T00:00:00.123456789Z', {}), /beyond milliseconds/i)
  assert.throws(() => run('time = 12:30:45.1234', {}), /beyond milliseconds/i)
  assert.match(run('created = 2024-01-01T00:00:00.123Z', {}), /\.123Z/)
})

test('limits input to 1 MiB before parsing', () => {
  assert.throws(() => run(`#${'x'.repeat(1024 * 1024)}`, {}), /1 MiB limit/i)
})
