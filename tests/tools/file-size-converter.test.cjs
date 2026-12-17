/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/file-size-converter/definition.ts')
const implementation = require('../../app/tools/file-size-converter/logic.ts')

test('file-size-converter follows its contract and provides a dedicated conversion interface', () => {
  assert.equal(tool.id, 'file-size-converter')
  assert.equal(tool.href, '/file-size-converter')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.equal(typeof implementation.convertAll, 'function')
  const source = require('node:fs').readFileSync('app/tools/file-size-converter/Tool.tsx', 'utf8')
  assert.match(source, /id="file-size-value"/)
  assert.match(source, /Conversion standard/)
  assert.match(source, /Equivalent sizes/)
  assert.doesNotMatch(source, /UniversalTool/)
})

test('converts decimal and binary units using their distinct multipliers', () => {
  assert.equal(JSON.parse(implementation.run('1000', { from: 'B', to: 'KB', precision: '6' })).result, 1)
  assert.equal(JSON.parse(implementation.run('1', { from: 'MB', to: 'MiB', precision: '6' })).result, 0.953674)
  assert.equal(JSON.parse(implementation.run('1024', { from: 'KiB', to: 'MiB', precision: '6' })).result, 1)
  assert.equal(JSON.parse(implementation.run('1', { from: 'EiB', to: 'EiB' })).result, 1)
})

test('supports fractional sizes, rounding, and zero', () => {
  assert.equal(JSON.parse(implementation.run('1536', { from: 'B', to: 'KiB', precision: '3' })).result, 1.5)
  assert.equal(JSON.parse(implementation.run('1.23456', { from: 'KB', to: 'B', precision: '2' })).result, 1234.56)
  assert.equal(JSON.parse(implementation.run('0', { from: 'GB', to: 'B' })).result, 0)
})

test('converts one input to every unit in the selected decimal or binary standard', () => {
  const decimal = JSON.parse(implementation.convertAll('1', { from: 'MB', system: 'decimal', precision: '6' }))
  assert.equal(decimal.system, 'decimal')
  assert.deepEqual(decimal.results.map(({ unit }) => unit), ['B', 'KB', 'MB', 'GB', 'TB', 'PB'])
  assert.equal(decimal.results[0].result, 1000000)
  assert.equal(decimal.results[3].result, 0.001)

  const binary = JSON.parse(implementation.convertAll('1', { from: 'MiB', system: 'binary', precision: '6' }))
  assert.equal(binary.system, 'binary')
  assert.deepEqual(binary.results.map(({ unit }) => unit), ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'])
  assert.equal(binary.results[0].result, 1048576)
  assert.equal(binary.results[3].result, 0.000977)
  const tiny = JSON.parse(implementation.convertAll('1', { from: 'B', system: 'binary' }))
  assert.ok(tiny.results.at(-1).result > 0)
  assert.throws(() => implementation.convertAll('1', { from: 'MB', system: 'binary' }), /does not belong/)
  assert.throws(() => implementation.convertAll('1', { system: 'other' }), /System must be/)
})

test('preserves exact whole-number inputs and rejects integers outside JavaScript safe range', () => {
  assert.equal(JSON.parse(implementation.run('9007199254740991', { from: 'B', to: 'B', precision: '0' })).result, 9007199254740991)
  assert.throws(() => implementation.run('9007199254740993', { from: 'B', to: 'B', precision: '0' }), /exact integer range/)
})

test('rejects negative, invalid, unknown, over-precise, and overflowing values', () => {
  assert.throws(() => implementation.run('-1', {}), /non-negative/)
  assert.throws(() => implementation.run('NaN', {}), /non-negative/)
  assert.throws(() => implementation.run('1', { from: 'unknown', to: 'B' }), /Unknown size unit/)
  assert.throws(() => implementation.run('1', { precision: '13' }), /precision/)
  assert.throws(() => implementation.run('1e300', { from: 'EiB', to: 'B' }), /outside the supported/)
  assert.throws(() => implementation.run('1', { extra: 'x' }), /Unknown option/)
})
