/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/barcode-generator/definition.ts')
const implementation = require('../../app/tools/barcode-generator/logic.ts')

test('barcode-generator follows the per-tool contract and is implemented', () => {
  assert.equal(tool.id, 'barcode-generator')
  assert.equal(tool.href, '/barcode-generator')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.defaultOptions.quietZone, '10')
  assert.equal(typeof implementation.run, 'function')
  const ui = require('node:fs').readFileSync('app/tools/barcode-generator/Tool.tsx', 'utf8')
  assert.doesNotMatch(ui, /UniversalTool/)
  assert.match(ui, /Code 128 — general text/)
  assert.doesNotMatch(ui, /texto geral/)
  assert.match(ui, /barcode-quiet-zone/)
  assert.match(ui, /barcode-format/)
  assert.match(ui, /Code 128 — general text/)
  assert.doesNotMatch(ui, /texto geral/)
})

test('generates SVG barcodes in the supported formats', () => {
  const cases = [
    ['DEMO-12345', 'code128'], ['ABC123', 'code39'], ['400638133393', 'ean13'],
    ['9638507', 'ean8'], ['12345678901', 'upca'], ['1234567890123', 'itf14'],
  ]
  for (const [value, format] of cases) {
    const svg = implementation.run(value, { format })
    assert.match(svg, /^<svg viewBox=/)
    assert.match(svg, /<\/svg>\s*$/)
  }
})

test('supports scale, height and human-readable text options', () => {
  const svg = implementation.run('HELLO', { scale: '2', height: '20', includeText: 'false' })
  assert.match(svg, /^<svg/)
})

test('adds a default 10-module quiet zone on both sides and allows adjustment', () => {
  const defaultMargin = implementation.run('HELLO', { scale: '3', includeText: 'false' })
  const explicitTen = implementation.run('HELLO', { scale: '3', quietZone: '10', includeText: 'false' })
  const noMargin = implementation.run('HELLO', { scale: '3', quietZone: '0', includeText: 'false' })
  const svgWidth = svg => Number(svg.match(/viewBox="0 0 (\d+)/)[1])
  assert.equal(defaultMargin, explicitTen)
  assert.equal(svgWidth(defaultMargin) - svgWidth(noMargin), 60)
  assert.throws(() => implementation.run('HELLO', { quietZone: '21' }), /quietZone must be a whole number from 0 to 20/)
  assert.throws(() => implementation.run('HELLO', { quietZone: '-1' }), /quietZone must be a whole number from 0 to 20/)
})

test('rejects empty input, unsupported formats, malformed numeric data and unknown options', () => {
  assert.throws(() => implementation.run('', {}), /Enter text or digits/)
  assert.throws(() => implementation.run('123', { format: 'unknown' }), /format must be one/)
  assert.throws(() => implementation.run('123', { format: 'ean13' }), /12 or 13 numeric digits/)
  assert.throws(() => implementation.run('x'.repeat(257), {}), /256 UTF-8 bytes/)
  assert.throws(() => implementation.run('HELLO\nWORLD', {}), /control characters/)
  assert.throws(() => implementation.run('HELLO', { scale: '0' }), /scale must be/)
  assert.throws(() => implementation.run('HELLO', { includeText: 'yes' }), /includeText/)
  assert.throws(() => implementation.run('HELLO', { extra: 'x' }), /Unknown option/)
})

test('preserves significant surrounding spaces and rejects Unicode control characters', () => {
  const spaced = implementation.run('  ABC  ', { format: 'code128' })
  const trimmed = implementation.run('ABC', { format: 'code128' })
  assert.notEqual(spaced, trimmed)
  assert.throws(() => implementation.run('ABC\u0085XYZ', {}), /control characters/)
})
