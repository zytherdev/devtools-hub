/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const { tool } = require('../../app/tools/number-base-converter/definition.ts')
const implementation = require('../../app/tools/number-base-converter/logic.ts')
const ui = fs.readFileSync('app/tools/number-base-converter/Tool.tsx', 'utf8')

test('number-base-converter follows the per-tool contract and provides a purpose-built interface', () => {
  assert.equal(tool.id, 'number-base-converter')
  assert.equal(tool.href, '/number-base-converter')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.doesNotMatch(ui, /UniversalTool|Options \(JSON\)|Run tool/)
  assert.match(ui, /From base/)
  assert.match(ui, /To base/)
  assert.match(ui, /Swap input and output bases/)
  assert.match(ui, /aria-live="polite"/)
})

test('converts decimal, binary, octal, hexadecimal, and base-36 integers', () => {
  assert.equal(implementation.run('255', { fromBase: '10', toBase: '16' }), 'ff')
  assert.equal(implementation.run('11111111', { fromBase: '2', toBase: '10' }), '255')
  assert.equal(implementation.run('377', { fromBase: '8', toBase: '2' }), '11111111')
  assert.equal(implementation.run('z', { fromBase: '36', toBase: '10' }), '35')
})

test('converts finite fractions and signed fractions exactly between bases', () => {
  assert.equal(implementation.run('0.625', { fromBase: '10', toBase: '2' }), '0.101')
  assert.equal(implementation.run('-A.8', { fromBase: '16', toBase: '10' }), '-10.5')
  assert.equal(implementation.run('.1', { fromBase: '16', toBase: '10' }), '0.0625')
  assert.equal(implementation.run('9007199254740993.5', { fromBase: '10', toBase: '10' }), '9007199254740993.5')
  assert.equal(implementation.run('-0.00', { fromBase: '10', toBase: '2' }), '0')
})

test('marks non-terminating fractional expansions instead of silently implying an exact result', () => {
  const result = implementation.run('0.1', { fromBase: '10', toBase: '2' })
  assert.match(result, /^0\.0001100110011/)
  assert.ok(result.endsWith('…'))
  assert.equal(result.length, 131)
})

test('preserves sign and arbitrary integer precision', () => {
  assert.equal(implementation.run('-9007199254740993', { fromBase: '10', toBase: '16' }), '-20000000000001')
  assert.equal(implementation.run('+ff', { fromBase: '16', toBase: '10' }), '255')
  assert.equal(implementation.run('0', { fromBase: '10', toBase: '2' }), '0')
})

test('rejects invalid digits, malformed fractions, bases, options, and excessive input', () => {
  assert.throws(() => implementation.run('2', { fromBase: '2', toBase: '10' }), /not valid in base/)
  assert.throws(() => implementation.run('10.5', { fromBase: '2', toBase: '10' }), /not valid in base/)
  assert.throws(() => implementation.run('10..5', { fromBase: '10', toBase: '2' }), /at most one radix point/)
  assert.throws(() => implementation.run('.', { fromBase: '10', toBase: '2' }), /must contain digits/)
  assert.throws(() => implementation.run('K', { fromBase: '36', toBase: '10' }), /not valid in base/)
  assert.throws(() => implementation.run('1', { fromBase: '1', toBase: '10' }), /base from 2 to 36/)
  assert.throws(() => implementation.run('', {}), /1 to 1000/)
  assert.throws(() => implementation.run('x'.repeat(1001), {}), /1 to 1000/)
  assert.throws(() => implementation.run('1', { extra: 'x' }), /Unknown option/)
})
