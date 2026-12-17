/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/lorem-ipsum/definition.ts')
const implementation = require('../../app/tools/lorem-ipsum/logic.ts')

test('lorem-ipsum follows the per-tool contract and has purpose-built generation controls', () => {
  assert.equal(tool.id, 'lorem-ipsum')
  assert.equal(tool.href, '/lorem-ipsum')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  const ui = require('node:fs').readFileSync('app/tools/lorem-ipsum/Tool.tsx', 'utf8')
  assert.doesNotMatch(ui, /UniversalTool|Options \(JSON\)|tool-input/)
  assert.match(ui, /HTML paragraphs/)
  assert.match(ui, /Generated text/)
})

test('generates the requested paragraphs, sentences, and word count deterministically', () => {
  const options = { paragraphs: '2', sentencesPerParagraph: '2', wordsPerSentence: '5', format: 'paragraphs' }
  const output = implementation.run('', options)
  assert.equal(output, implementation.run('', options))
  assert.equal(output.split('\n\n').length, 2)
  assert.equal((output.match(/\./g) ?? []).length, 4)
  for (const sentence of output.match(/[^.]+\./g)) assert.equal(sentence.trim().split(/\s+/).length, 5)
})

test('single format combines paragraphs into one continuous block', () => {
  const output = implementation.run('', { paragraphs: '2', sentencesPerParagraph: '1', wordsPerSentence: '4', format: 'single' })
  assert.equal(output.includes('\n'), false)
  assert.equal((output.match(/\./g) ?? []).length, 2)
})

test('HTML format wraps each generated paragraph in its own paragraph element', () => {
  const output = implementation.run('', { paragraphs: '2', sentencesPerParagraph: '2', wordsPerSentence: '5', format: 'html' })
  const paragraphs = output.split('\n')
  assert.equal(paragraphs.length, 2)
  assert.match(paragraphs[0], /^<p>.*<\/p>$/)
  assert.match(paragraphs[1], /^<p>.*<\/p>$/)
  assert.equal((output.match(/<p>/g) ?? []).length, 2)
  assert.equal((output.match(/<\/p>/g) ?? []).length, 2)
  assert.equal((output.match(/\./g) ?? []).length, 4)
  for (const paragraph of paragraphs) {
    const text = paragraph.replace(/^<p>|<\/p>$/g, '')
    for (const sentence of text.match(/[^.]+\./g)) assert.equal(sentence.trim().split(/\s+/).length, 5)
  }
})

test('generates an exact requested count of sentences or words', () => {
  const sentences = implementation.run('', { unit: 'sentences', count: '4', wordsPerSentence: '6' })
  assert.equal((sentences.match(/\./g) ?? []).length, 4)
  for (const sentence of sentences.match(/[^.]+\./g)) assert.equal(sentence.trim().split(/\s+/).length, 6)

  const words = implementation.run('', { unit: 'words', count: '7' })
  assert.equal(words.trim().split(/\s+/).length, 7)
  assert.equal((words.match(/\./g) ?? []).length, 1)
})

test('accepts maximum settings without exceeding the documented output ceiling', () => {
  const output = implementation.run('', { paragraphs: '50', sentencesPerParagraph: '20', wordsPerSentence: '50', format: 'paragraphs' })
  assert.equal(output.split('\n\n').length, 50)
  assert.equal((output.match(/\./g) ?? []).length, 1000)
  assert.equal(output.length, 331481)
  assert.ok(output.length <= 500_000)
})

test('validates input, options, formats, and numeric boundaries', () => {
  assert.throws(() => implementation.run('seed', {}), /does not accept input text/)
  assert.throws(() => implementation.run('', { format: 'markdown' }), /format must be/)
  assert.throws(() => implementation.run('', { paragraphs: '0' }), /paragraphs must be/)
  assert.throws(() => implementation.run('', { sentencesPerParagraph: '21' }), /sentencesPerParagraph/)
  assert.throws(() => implementation.run('', { wordsPerSentence: '2' }), /wordsPerSentence/)
  assert.throws(() => implementation.run('', { unit: 'characters', count: '3' }), /unit must be/)
  assert.throws(() => implementation.run('', { unit: 'words', count: '10001' }), /words must be/)
  assert.throws(() => implementation.run('', { extra: 'x' }), /Unknown option/)
})
