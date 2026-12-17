/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/csv-to-json/definition.ts')
const implementation = require('../../app/tools/csv-to-json/logic.ts')

test('csv-to-json follows the per-tool contract', () => {
  assert.equal(tool.id, 'csv-to-json')
  assert.equal(tool.href, '/csv-to-json')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/csv-to-json/logic.ts')

test('CSV to JSON auto-detects delimiters outside quotes and preserves quoted newlines', () => {
  const input = 'name;note;code\r\n"Ada; Lovelace";"first line\r\nsecond line";00721\r\nGrace;"a ""quoted"" word";8'
  assert.equal(tool.defaultOptions.delimiter, 'auto')
  assert.equal(implementation.detectDelimiter(input), ';')
  const result = JSON.parse(run(input, { headers: 'true', infer: 'true', indent: '0' }))
  assert.deepEqual(result, [
    { name: 'Ada; Lovelace', note: 'first line\r\nsecond line', code: '00721' },
    { name: 'Grace', note: 'a "quoted" word', code: 8 },
  ])
})

test('CSV to JSON auto-detects TSV and supports headerless array output', () => {
  const input = 'Ada\t"one\tand two"\nGrace\tok'
  assert.equal(implementation.detectDelimiter(input), '\t')
  const result = JSON.parse(run(input, { delimiter: 'auto', headers: 'false', structure: 'arrays', infer: 'false', indent: '0' }))
  assert.deepEqual(result, [['Ada', 'one\tand two'], ['Grace', 'ok']])
})

test('CSV to JSON parses quoted delimiters and infers requested types', () => {
  const result = JSON.parse(run('name,score,active\n"Ada, Lovelace",42,true\nGrace,36,false', { headers: 'true', infer: 'true', structure: 'objects', indent: '0' }))
  assert.deepEqual(result, [{ name: 'Ada, Lovelace', score: 42, active: true }, { name: 'Grace', score: 36, active: false }])
})

test('CSV to JSON strips a UTF-8 BOM before the first header only', () => {
  const result = JSON.parse(run('\uFEFFname,score\nAda,42', { headers: 'true', infer: 'true', indent: '0' }))
  assert.deepEqual(result, [{ name: 'Ada', score: 42 }])
})

test('CSV to JSON reports malformed quoted fields with row context', () => {
  assert.throws(() => run('name\n"unfinished', {}), /Unterminated quoted field.*row 2/)
})
