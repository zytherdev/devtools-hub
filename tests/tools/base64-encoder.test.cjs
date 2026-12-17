/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/base64-encoder/definition.ts')
const implementation = require('../../app/tools/base64-encoder/logic.ts')

test('base64-encoder follows the per-tool contract', () => {
  assert.equal(tool.id, 'base64-encoder')
  assert.equal(tool.href, '/base64-encoder')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/base64-encoder/logic.ts')

test('Base64 round-trips Unicode text', () => {
  const text = 'DevTools Hub — café 🌱'
  assert.equal(run(run(text, { operation: 'encode' }), { operation: 'decode' }), text)
})

test('Base64 round-trips a leading UTF-8 BOM as text instead of stripping it', () => {
  const text = '\uFEFFtext after BOM'
  assert.equal(run(run(text, { operation: 'encode' }), { operation: 'decode' }), text)
})

test('Base64 rejects malformed UTF-8 rather than replacing bytes', () => {
  assert.throws(() => run('////', { operation: 'decode' }), /UTF-8|encoded data/i)
})

test('Base64 rejects unpaired UTF-16 surrogates rather than silently replacing them', () => {
  assert.throws(() => run('\uD800', { operation: 'encode' }), /unpaired UTF-16 surrogate/i)
  assert.throws(() => run('\uDC00', { operation: 'encode' }), /unpaired UTF-16 surrogate/i)
})

test('binary Base64 preserves arbitrary bytes and supports URL-safe unpadded output', () => {
  const { encodeBase64Bytes, decodeBase64Bytes } = implementation
  const bytes = new Uint8Array([0xfb, 0xff, 0x00, 0xc3, 0x28])
  const encoded = encodeBase64Bytes(bytes, { urlSafe: 'true', padding: 'false' })

  assert.doesNotMatch(encoded, /[+/=]/)
  assert.deepEqual(decodeBase64Bytes(encoded, { urlSafe: 'true', allowUnpadded: 'true' }), bytes)
  assert.deepEqual(decodeBase64Bytes(encodeBase64Bytes(bytes)), bytes)
})
