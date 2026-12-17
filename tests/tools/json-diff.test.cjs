/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/json-diff/definition.ts')
const implementation = require('../../app/tools/json-diff/logic.ts')

test('json-diff follows the per-tool contract and exposes its comparison UI', () => {
  assert.equal(tool.id, 'json-diff')
  assert.equal(tool.href, '/json-diff')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.equal(tool.name, 'JSON Diff')
  assert.match(require('node:fs').readFileSync('app/tools/json-diff/Tool.tsx', 'utf8'), /Before JSON/)
})

test('emits add, remove, and replace operations with JSON paths and previous/new values', () => {
  const result = JSON.parse(implementation.run(JSON.stringify({
    before: { name: 'Ada', age: 36, address: { city: 'London', postal: 'x' } },
    after: { name: 'Grace', address: { city: 'London', street: 'Main' }, active: true },
  })))
  assert.deepEqual(result, [
    { op: 'add', path: '/active', value: true },
    { op: 'remove', path: '/address/postal', value: 'x' },
    { op: 'add', path: '/address/street', value: 'Main' },
    { op: 'remove', path: '/age', value: 36 },
    { op: 'replace', path: '/name', before: 'Ada', after: 'Grace' },
  ])
})

test('escapes JSON Pointer tokens and compares same-length arrays by index', () => {
  const result = JSON.parse(implementation.run(JSON.stringify({ before: { 'a/b~c': [1, 2] }, after: { 'a/b~c': [1, 3] } })))
  assert.deepEqual(result, [{ op: 'replace', path: '/a~1b~0c/1', before: 2, after: 3 }])
})

test('reports different-length arrays as one changed value and handles equality', () => {
  const arrayDiff = JSON.parse(implementation.run('{"before":{"items":[1]},"after":{"items":[1,2]}}'))
  assert.deepEqual(arrayDiff, [{ op: 'replace', path: '/items', before: [1], after: [1, 2] }])
  assert.deepEqual(JSON.parse(implementation.run('{"before":{"x":1},"after":{"x":1}}')), [])
})

test('treats negative zero as equal to zero, which JSON output cannot distinguish', () => {
  assert.deepEqual(JSON.parse(implementation.run('{"before":-0,"after":0}')), [])
})

test('compares nested array entries and whole-array changes and presents accessible visual results', () => {
  const nestedArray = JSON.parse(implementation.run('{"before":{"rows":[{"id":1},{"id":2}]},"after":{"rows":[{"id":1},{"id":3}]}}'))
  assert.deepEqual(nestedArray, [{ op: 'replace', path: '/rows/1/id', before: 2, after: 3 }])
  const differentLength = JSON.parse(implementation.run('{"before":["a","b"],"after":["a"]}'))
  assert.deepEqual(differentLength, [{ op: 'replace', path: '', before: ['a', 'b'], after: ['a'] }])

  const source = require('node:fs').readFileSync('app/tools/json-diff/Tool.tsx', 'utf8')
  assert.match(source, /Before/)
  assert.match(source, /After/)
  assert.match(source, /Copy path/)
  assert.match(source, /Copy operation/)
  assert.doesNotMatch(source, /JSON anterior|Comparar JSON|Copiar caminho|Copiar operação/)
  assert.match(source, /aria-live="polite"/)
  assert.match(source, /min-h-64 w-full resize-y/)
})

test('enforces depth and node limits inside added or removed subtrees', () => {
  let deeplyNested = 0
  for (let index = 0; index < 51; index += 1) deeplyNested = [deeplyNested]
  assert.throws(() => implementation.run(JSON.stringify({ before: {}, after: { added: deeplyNested } })), /maximum depth/)

  const manyNodes = new Array(100_001).fill(0)
  assert.throws(() => implementation.run(JSON.stringify({ before: {}, after: { added: manyNodes } })), /100,000-node limit/)
})

test('rejects malformed payloads, options, excessive depth, and oversized input', () => {
  for (const input of ['', '{', '[]', '{"before":1}', '{"before":1,"after":2,"extra":3}']) assert.throws(() => implementation.run(input, {}))
  assert.throws(() => implementation.run('{"before":1,"after":2}', { extra: 'x' }), /does not accept options/)
  const nested = value => ({ x: value })
  let before = 0
  let after = 0
  for (let i = 0; i < 52; i += 1) { before = nested(before); after = nested(after) }
  assert.throws(() => implementation.run(JSON.stringify({ before, after }), {}), /maximum depth/)
  assert.throws(() => implementation.run(' '.repeat(1_000_001), {}), /1,000,000/)
})
