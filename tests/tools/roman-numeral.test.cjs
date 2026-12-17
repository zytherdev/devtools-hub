/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const { tool } = require('../../app/tools/roman-numeral/definition.ts')
const implementation = require('../../app/tools/roman-numeral/logic.ts')
const uiSource = fs.readFileSync('app/tools/roman-numeral/Tool.tsx', 'utf8')

test('roman-numeral follows the per-tool contract and provides a dedicated converter UI', () => {
  assert.equal(tool.id, 'roman-numeral')
  assert.equal(tool.href, '/roman-numeral')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.doesNotMatch(uiSource, /UniversalTool/)
  assert.match(uiSource, /Conversion direction/)
  assert.match(uiSource, /Copy results/)
})

test('converts Arabic numbers to canonical Roman numerals', () => {
  assert.equal(implementation.run('1', {}), 'I')
  assert.equal(implementation.run('4', {}), 'IV')
  assert.equal(implementation.run('944', {}), 'CMXLIV')
  assert.equal(implementation.run('2024', {}), 'MMXXIV')
  assert.equal(implementation.run('3999', {}), 'MMMCMXCIX')
})

test('converts canonical Roman numerals to Arabic and accepts lowercase', () => {
  assert.equal(implementation.run('MMXXIV', { mode: 'roman-to-arabic' }), '2024')
  assert.equal(implementation.run('iv', { mode: 'roman-to-arabic' }), '4')
  assert.equal(implementation.run('MMMCMXCIX', { mode: 'roman-to-arabic' }), '3999')
})

test('converts batches separated by whitespace, commas, semicolons, and line breaks in input order', () => {
  assert.equal(implementation.run('5, 20; 2025\n3999', {}), 'V\nXX\nMMXXV\nMMMCMXCIX')
  assert.equal(implementation.run('v XX\nmmxxv', { mode: 'roman-to-arabic' }), '5\n20\n2025')
})

test('reports the position of an invalid item in a batch and limits batch size', () => {
  assert.throws(() => implementation.run('1, 4, 4000', {}), /Value 3: Arabic number must be from 1 to 3999/)
  assert.throws(() => implementation.run('I, IIII, V', { mode: 'roman-to-arabic' }), /Value 2: Roman numeral is not in canonical form/)
  assert.throws(() => implementation.run(Array(101).fill('1').join(' '), {}), /no more than 100 values/)
})

test('rejects Unicode characters that uppercase to ASCII Roman letters', () => {
  assert.throws(() => implementation.run('ı', { mode: 'roman-to-arabic' }), /Enter a Roman numeral/)
})

test('rejects out-of-range Arabic numbers and noncanonical Roman forms', () => {
  for (const input of ['0', '4000', '-1', '01', '1.5']) assert.throws(() => implementation.run(input, { mode: 'arabic-to-roman' }))
  for (const input of ['IIII', 'IC', 'VV', 'MMMM', 'ABC', '']) assert.throws(() => implementation.run(input, { mode: 'roman-to-arabic' }))
  assert.throws(() => implementation.run('10', { mode: 'other' }), /mode must be/)
  assert.throws(() => implementation.run('10', { extra: 'x' }), /Unknown option/)
})
