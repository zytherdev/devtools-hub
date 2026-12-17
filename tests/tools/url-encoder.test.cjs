/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/url-encoder/definition.ts')
const implementation = require('../../app/tools/url-encoder/logic.ts')

test('url-encoder follows the per-tool contract', () => {
  assert.equal(tool.id, 'url-encoder')
  assert.equal(tool.href, '/url-encoder')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/url-encoder/logic.ts')

test('URL component encoding round-trips UTF-8 text', () => {
  const encoded = run('café & 100%', { operation: 'encode' })
  assert.equal(encoded, 'caf%C3%A9%20%26%20100%25')
  assert.equal(run(encoded, { operation: 'decode' }), 'café & 100%')
})

test('form-field encoding follows plus-for-space and form-safe character rules', () => {
  const source = "1+1 ≡ 2%20‽ !'()~*"
  const encoded = run(source, { operation: 'encode', encoding: 'form' })
  assert.equal(encoded, '1%2B1+%E2%89%A1+2%2520%E2%80%BD+%21%27%28%29%7E*')
  assert.equal(run(encoded, { operation: 'decode', encoding: 'form' }), source)
})

test('form-field decoding turns plus into space while component decoding preserves it', () => {
  assert.equal(run('a+b%2Bc', { operation: 'decode', encoding: 'form' }), 'a b+c')
  assert.equal(run('a+b%2Bc', { operation: 'decode', encoding: 'component' }), 'a+b+c')
})

test('URL decoder rejects malformed percent escapes and invalid UTF-8', () => {
  assert.throws(() => run('%C0%AF', { operation: 'decode' }), /Malformed percent-encoding|invalid UTF-8/i)
  assert.throws(() => run('%ZZ', { operation: 'decode', encoding: 'form' }), /Malformed percent-encoding|invalid UTF-8/i)
})

test('URL decoder rejects literal unpaired UTF-16 surrogates', () => {
  assert.throws(() => run('\uD800', { operation: 'encode' }), /unpaired UTF-16 high surrogate/i)
  assert.throws(() => run('\uDC00', { operation: 'encode' }), /unpaired UTF-16 low surrogate/i)
})

test('URL encoding rejects unsupported format options', () => {
  assert.throws(() => run('text', { encoding: 'url' }), /URL encoding must be/)
})
