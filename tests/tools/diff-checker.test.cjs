/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const { tool } = require('../../app/tools/diff-checker/definition.ts')
const { MAX_INPUT_LENGTH, MAX_LINES_PER_SIDE, compareTexts, run } = require('../../app/tools/diff-checker/logic.ts')

const SEPARATOR = '---8<---'
const input = (original, updated, separator = SEPARATOR) => `${original}\n${separator}\n${updated}`
const HEADERS = '--- Original\n+++ Updated'

test('diff-checker is implemented with a dedicated responsive comparison interface', () => {
  assert.equal(tool.id, 'diff-checker')
  assert.equal(tool.href, '/diff-checker')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.outputExtension, 'txt')
  assert.deepEqual(tool.defaultOptions, {})
  assert.match(tool.exampleInput, /\n---8<---\n/)
  const component = fs.readFileSync(require.resolve('../../app/tools/diff-checker/Tool.tsx'), 'utf8')
  assert.doesNotMatch(component, /UniversalTool/)
  assert.match(component, /id="diff-original"/)
  assert.match(component, /id="diff-updated"/)
  assert.match(component, /hidden lg:block/)
  assert.match(component, /grid grid-cols-2/)
  assert.match(component, /Unified diff with line numbers/)
  assert.match(component, /Removed/)
  assert.match(component, /Added/)
})

test('structured comparison aligns additions, removals, context, and both line numbers', () => {
  const result = compareTexts('first\nold value\nlast', 'first\nnew value\nlast')
  assert.deepEqual(result, {
    rows: [
      { kind: 'context', text: 'first', originalLine: 1, updatedLine: 1 },
      { kind: 'removed', text: 'old value', originalLine: 2, updatedLine: null },
      { kind: 'added', text: 'new value', originalLine: null, updatedLine: 2 },
      { kind: 'context', text: 'last', originalLine: 3, updatedLine: 3 },
    ],
    added: 1,
    removed: 1,
    unchanged: false,
  })
})

test('structured comparison numbers insertions and deletions on the correct side', () => {
  assert.deepEqual(compareTexts('one\nthree', 'one\ntwo\nthree'), {
    rows: [
      { kind: 'context', text: 'one', originalLine: 1, updatedLine: 1 },
      { kind: 'added', text: 'two', originalLine: null, updatedLine: 2 },
      { kind: 'context', text: 'three', originalLine: 2, updatedLine: 3 },
    ],
    added: 1,
    removed: 0,
    unchanged: false,
  })
  assert.deepEqual(compareTexts('one\ntwo\nthree', 'one\nthree').rows[1], {
    kind: 'removed', text: 'two', originalLine: 2, updatedLine: null,
  })
})

test('structured comparison handles unchanged and empty inputs without fake diff rows', () => {
  assert.deepEqual(compareTexts('same\ntext\n', 'same\ntext'), {
    rows: [
      { kind: 'context', text: 'same', originalLine: 1, updatedLine: 1 },
      { kind: 'context', text: 'text', originalLine: 2, updatedLine: 2 },
    ],
    added: 0,
    removed: 0,
    unchanged: true,
  })
  assert.deepEqual(compareTexts('', ''), { rows: [], added: 0, removed: 0, unchanged: true })
  assert.equal(compareTexts('old', 'new').unchanged, false)
})

test('emits only headers for identical text and ignores a final newline difference', () => {
  assert.equal(run(input('line 1\nline 2', 'line 1\nline 2\n')), `${HEADERS}\n line 1\n line 2`)
  assert.equal(run(input('', '')), HEADERS)
})

test('marks inserted lines with + and preserves unchanged lines with a space', () => {
  assert.equal(run(input('a\nc', 'a\nb\nc')), `${HEADERS}\n a\n+b\n c`)
})

test('marks removed lines with -', () => {
  assert.equal(run(input('a\nb\nc', 'a\nc')), `${HEADERS}\n a\n-b\n c`)
})

test('represents replacements deterministically as a removal followed by an addition', () => {
  assert.equal(run(input('antes', 'depois')), `${HEADERS}\n-antes\n+depois`)
})

test('compares blank lines without confusing them with a final newline', () => {
  assert.equal(run(input('a\n\n\n', 'a\nx')), `${HEADERS}\n a\n-\n-\n+x`)
  assert.equal(run(input('\n', '')), `${HEADERS}\n-`)
})

test('accepts a custom separator and CRLF line endings', () => {
  const customInput = input('old', 'new', '===')
  assert.equal(run(customInput.replace(/\n/g, '\r\n'), { separator: '===' }), `${HEADERS}\n-old\n+new`)
})

test('accepts the character limit and rejects longer input', () => {
  const accepted = `${'x'.repeat(MAX_INPUT_LENGTH - ('\n' + SEPARATOR).length)}\n${SEPARATOR}`
  assert.equal(accepted.length, MAX_INPUT_LENGTH)
  assert.equal(run(accepted), `${HEADERS}\n-${'x'.repeat(MAX_INPUT_LENGTH - ('\n' + SEPARATOR).length)}`)

  const rejected = `${'x'.repeat(MAX_INPUT_LENGTH - ('\n' + SEPARATOR).length + 1)}\n${SEPARATOR}`
  assert.equal(rejected.length, MAX_INPUT_LENGTH + 1)
  assert.throws(() => run(rejected), /no more than 200,000 characters/i)
})

test('accepts up to 2,000 lines per side and rejects 2,001', () => {
  const maxSide = Array(MAX_LINES_PER_SIDE).fill('linha').join('\n')
  assert.ok(run(input(maxSide, '')).startsWith(HEADERS))
  const tooMany = Array(MAX_LINES_PER_SIDE + 1).fill('linha').join('\n')
  assert.throws(() => run(input(tooMany, '')), /Original text.*2,000 lines/i)
  assert.throws(() => run(input('', tooMany)), /Updated text.*2,000 lines/i)
})

test('rejects invalid input types and missing or repeated separators', () => {
  assert.throws(() => run(null), /input must be a string/i)
  assert.throws(() => run('without marker'), /exactly one line/i)
  assert.throws(() => run(input('a', 'b') + `\n${SEPARATOR}`), /more than one line/i)
})

test('rejects invalid options and separators outside the rules', () => {
  assert.throws(() => run(input('a', 'b'), { unexpected: 'sim' }), /unknown option/i)
  assert.throws(() => run(input('a', 'b'), null), /options must be an object/i)
  assert.throws(() => run(input('a', 'b'), []), /options must be an object/i)
  assert.throws(() => run(input('a', 'b'), { separator: '' }), /cannot be empty/i)
  assert.throws(() => run(input('a', 'b'), { separator: 's'.repeat(81) }), /no more than 80 characters/i)
  assert.throws(() => run(input('a', 'b'), { separator: 'line\nbreak' }), /control characters/i)
  assert.throws(() => run(input('a', 'b'), { separator: 42 }), /must be a string/i)
})
