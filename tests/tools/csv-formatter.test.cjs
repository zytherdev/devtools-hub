/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/csv-formatter/definition.ts')
const implementation = require('../../app/tools/csv-formatter/logic.ts')

test('csv-formatter follows the per-tool contract', () => {
  assert.equal(tool.id, 'csv-formatter')
  assert.equal(tool.href, '/csv-formatter')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  assert.deepEqual(tool.defaultOptions, { delimiter: 'auto', outputDelimiter: ',', trimWhitespace: 'false', skipEmptyRows: 'true' })
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/csv-formatter/logic.ts')

test('normalizes record and quoted line endings, BOM, whitespace, and escaped quotes', () => {
  const input = '\uFEFFname;value\r\nAda;"line 1\r\nline 2"\r\n"say ""hi"""; x '
  assert.equal(run(input, { delimiter: 'semicolon' }), 'name;value\nAda;"line 1\nline 2"\n"say ""hi""";" x "')
})

test('supports comma defaults, tab aliases, custom one-character delimiters, and empty cells', () => {
  assert.equal(run('name,value\r\nAda,"x,y"\r\n', {}), 'name,value\nAda,"x,y"')
  assert.equal(run('a\tb\nc\td', { delimiter: 'tab' }), 'a\tb\nc\td')
  assert.equal(run('a|b\nc|d', { delimiter: '|' }), 'a|b\nc|d')
  assert.equal(run('a,,b\n""', {}), 'a,"",b\n""')
  assert.equal(run('short\nlong,row', {}), 'short\nlong,row')
})

test('autodetects quoted-delimited input and normalizes delimiter, whitespace, and blank lines', () => {
  const input = 'name;notes\r\nAda;"ships, APIs"\r\n\r\nLin; builds tools'
  assert.equal(run(input, { delimiter: 'auto', outputDelimiter: ',', trimWhitespace: true }), 'name,notes\nAda,"ships, APIs"\nLin,builds tools')
  assert.equal(run('a,b\n\n1,2', { delimiter: ',', skipEmptyRows: false }), 'a,b\n""\n1,2')
  assert.equal(run('a,b\n\n1,2', { delimiter: ',' }), 'a,b\n1,2')
  assert.equal(run('a, b\n', { trimWhitespace: 'true' }), 'a,b')
  assert.equal(run('a,b\n\n1,2', { delimiter: ',', skipEmptyRows: 'false' }), 'a,b\n""\n1,2')
})

test('rejects malformed quoting rather than silently accepting it', () => {
  assert.throws(() => run('a"b,c', {}), /quoted field must start/i)
  assert.throws(() => run('"a"x,b', {}), /after a closing quote/i)
  assert.throws(() => run('"a" ,b', {}), /after a closing quote/i)
  assert.throws(() => run('"unfinished', {}), /unterminated quoted field/i)
})

test('validates delimiter options and input before parsing', () => {
  assert.throws(() => run('', {}), /paste data/i)
  assert.throws(() => run('\uFEFF', {}), /paste data/i)
  assert.throws(() => run('a,b', { delimiter: '::' }), /delimiter must be one character/i)
  assert.throws(() => run('a,b', { delimiter: '"' }), /cannot be a quote/i)
  assert.throws(() => run('a,b', { typo: ',' }), /unknown option/i)
  assert.throws(() => run('a,b', null), /options must be a JSON object/i)
})

test('enforces input, field, column, and row limits', () => {
  assert.throws(() => run('x'.repeat(5 * 1024 * 1024 + 1), {}), /input exceeds.*character limit/i)
  assert.throws(() => run('x'.repeat(1_000_001), {}), /field exceeds.*character limit/i)
  assert.throws(() => run(Array(1_002).fill('x').join(','), {}), /row exceeds.*column limit/i)
  assert.throws(() => run('x\n'.repeat(100_001), {}), /exceeds.*row limit/i)
})
