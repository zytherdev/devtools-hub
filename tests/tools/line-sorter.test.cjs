/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/line-sorter/definition.ts')
const implementation = require('../../app/tools/line-sorter/logic.ts')

test('line-sorter follows the per-tool contract and exposes purpose-built controls', () => {
  assert.equal(tool.id, 'line-sorter')
  assert.equal(tool.href, '/line-sorter')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  const ui = require('node:fs').readFileSync('app/tools/line-sorter/Tool.tsx', 'utf8')
  assert.match(ui, /Natural \(file2 before file10\)/)
  assert.match(ui, /Remove duplicates/)
  assert.match(ui, /aria-labelledby="line-sorter-controls-heading"/)
  assert.doesNotMatch(ui, /UniversalTool|Options \(JSON\)/)
})

test('sorts alphabetically with stable case-insensitive ordering', () => {
  assert.equal(implementation.run('banana\nApple\napricot', { order: 'alphabetical-asc' }), 'Apple\napricot\nbanana')
  assert.equal(implementation.run('banana\nApple', { order: 'alphabetical-desc' }), 'banana\nApple')
})

test('sorts numeric values numerically rather than lexicographically', () => {
  assert.equal(implementation.run('10\n2\n-1.5', { order: 'numeric-asc' }), '-1.5\n2\n10')
  assert.equal(implementation.run('10\n2\n-1.5', { order: 'numeric-desc' }), '10\n2\n-1.5')
})

test('sorts naturally and by Unicode code-point line length while preserving ties', () => {
  assert.equal(implementation.run('file10.txt\nfile2.txt\nfile1.txt', { order: 'natural-asc' }), 'file1.txt\nfile2.txt\nfile10.txt')
  assert.equal(implementation.run('éé\na\n🙂\nabc', { order: 'length-asc' }), 'a\n🙂\néé\nabc')
  assert.equal(implementation.run('pear\nkiwi\nfig', { order: 'length-desc' }), 'pear\nkiwi\nfig')
})

test('numeric sorting keeps exact decimals before naturally sorted non-numeric lines', () => {
  assert.equal(implementation.run('file10\n10\nfile2\n2\n-1\nnotes', { order: 'numeric-asc' }), '-1\n2\n10\nfile2\nfile10\nnotes')
  assert.equal(implementation.run('zeta\nfile2\nfile10', { order: 'numeric-desc' }), 'zeta\nfile10\nfile2')
  assert.equal(implementation.run('file2\n10\nfile10\n2\nzeta', { order: 'numeric-desc' }), '10\n2\nzeta\nfile10\nfile2')
})

test('compares decimal values exactly without Number precision loss or overflow', () => {
  assert.equal(implementation.run('9007199254740993\n9007199254740992', { order: 'numeric-asc' }), '9007199254740992\n9007199254740993')
  assert.equal(implementation.run('1.0000000000000002\n1.0000000000000001', { order: 'numeric-asc' }), '1.0000000000000001\n1.0000000000000002')
  assert.equal(implementation.run('1' + '0'.repeat(309) + '\n' + '9'.repeat(310), { order: 'numeric-asc' }), '1' + '0'.repeat(309) + '\n' + '9'.repeat(310))
  assert.equal(implementation.run('-0\n0.000\n+0', { order: 'numeric-asc' }), '-0\n0.000\n+0')
})

test('supports reverse order, stable deduplication, trim and empty filtering', () => {
  assert.equal(implementation.run(' a \nb\na\n', { order: 'reverse', unique: 'true', trimWhitespace: 'true', ignoreEmpty: 'true' }), 'b\na')
  assert.equal(implementation.run('a\nb\na', { unique: 'true' }), 'a\nb')
  assert.equal(implementation.run('', {}), '')
})

test('rejects malformed options, unknown modes, and oversized inputs', () => {
  assert.throws(() => implementation.run('a', { order: 'random' }), /order must be/)
  assert.throws(() => implementation.run('a', { unique: 'yes' }), /unique/)
  assert.throws(() => implementation.run('a', { extra: 'x' }), /Unknown option/)
  assert.throws(() => implementation.run('x'.repeat(1_000_001), {}), /1,000,000/)
  assert.throws(() => implementation.run(Array(100_002).fill('x').join('\n'), {}), /at most 100,000 lines/)
})
