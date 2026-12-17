/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/uuid-generator/definition.ts')
const implementation = require('../../app/tools/uuid-generator/logic.ts')

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const UUID_V7_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function replaceGlobal(name, value, callback) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  try {
    return callback()
  } finally {
    if (original) Object.defineProperty(globalThis, name, original)
    else delete globalThis[name]
  }
}

function replaceWebCrypto(value, callback) {
  return replaceGlobal('crypto', value, callback)
}

test('uuid-generator follows the per-tool contract and has a purpose-built generator UI', () => {
  assert.equal(tool.id, 'uuid-generator')
  assert.equal(tool.href, '/uuid-generator')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.defaultOptions.version, '4')
  assert.equal(typeof implementation.run, 'function')
  const ui = require('node:fs').readFileSync('app/tools/uuid-generator/Tool.tsx', 'utf8')
  assert.doesNotMatch(ui, /UniversalTool|<textarea/)
  assert.match(ui, /UUID v4/)
  assert.match(ui, /UUID v7/)
  assert.match(ui, /Copy all/)
  assert.doesNotMatch(ui, /Copiar|Gerar UUID|Configurações/)
})

test('generates UUID v4 format with version and RFC variant bits', () => {
  const uuid = implementation.run('', {})
  assert.match(uuid, UUID_V4_PATTERN)
  assert.equal(uuid.length, 36)
})

test('generates v4 or v7 count with exactly one UUID per output line', () => {
  const v4Uuids = implementation.run('', { version: '4', count: '4' }).split('\n')
  assert.equal(v4Uuids.length, 4)
  for (const uuid of v4Uuids) assert.match(uuid, UUID_V4_PATTERN)

  const v7Uuids = implementation.run('', { version: '7', count: '3' }).split('\n')
  assert.equal(v7Uuids.length, 3)
  for (const uuid of v7Uuids) assert.match(uuid, UUID_V7_PATTERN)
})

test('generates RFC 9562 v7 timestamp, version and variant fields in the prescribed positions', () => {
  const uuid = replaceGlobal('Date', { now: () => 1645557742000 }, () =>
    replaceWebCrypto({ getRandomValues(bytes) { bytes.fill(0xff); return bytes } }, () =>
      implementation.run('', { version: '7' }),
    ),
  )

  assert.equal(uuid, '017f22e2-79b0-7fff-bfff-ffffffffffff')
  assert.match(uuid, UUID_V7_PATTERN)
})

test('supports uppercase and compact format without hyphens', () => {
  const uppercase = implementation.run('', { uppercase: 'true' })
  const compact = implementation.run('', { hyphens: 'false' })
  assert.match(uppercase, /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/)
  assert.match(compact, /^[0-9a-f]{32}$/)
})

test('uses Web Crypto bytes directly and applies UUID v4 bits', () => {
  let calls = 0
  const uuid = replaceWebCrypto({
    getRandomValues(bytes) {
      calls += 1
      assert.equal(bytes.byteLength, 16)
      bytes.fill(0)
      return bytes
    },
  }, () => implementation.run('', {}))

  assert.equal(calls, 1)
  assert.equal(uuid, '00000000-0000-4000-8000-000000000000')
})

test('fails closed when Web Crypto is absent or throws', () => {
  assert.throws(
    () => replaceWebCrypto(undefined, () => implementation.run('', {})),
    /Web Crypto is not supported/,
  )
  assert.throws(
    () => replaceWebCrypto({ getRandomValues() { throw new Error('unavailable') } }, () => implementation.run('', {})),
    /could not provide random bytes/,
  )
})

test('rejects unsupported versions and v5-only namespace/name settings', () => {
  assert.throws(() => implementation.run('', { version: '5' }), /version.*must be "4" or "7"/)
  assert.throws(() => implementation.run('', { version: null }), /version.*must be "4" or "7"/)
  assert.throws(() => implementation.run('', { namespace: 'dns' }), /only used by UUID v5/)
  assert.throws(() => implementation.run('', { name: 'example.test' }), /only used by UUID v5/)
})

test('validates count syntax and enforces the 1-to-1000 boundary', () => {
  for (const count of ['', '0', '-1', '1.5', '1e2', '1001', '9007199254740992']) {
    assert.throws(() => implementation.run('', { count }), /count.*whole number from 1 to 1000/)
  }
  const output = implementation.run('', { count: '1000' })
  assert.equal(output.split('\n').length, 1000)
  assert.match(output.split('\n')[999], UUID_V4_PATTERN)
})

test('rejects user text, unknown option keys, invalid format flags, and non-string count values', () => {
  assert.throws(() => implementation.run('user content', {}), /does not accept input text/)
  assert.throws(() => implementation.run('', { extra: 'value' }), /Unknown option/)
  assert.throws(() => implementation.run('', { count: 2 }), /count.*whole number from 1 to 1000/)
  assert.throws(() => implementation.run('', { uppercase: 'yes' }), /uppercase.*must be "true" or "false"/)
  assert.throws(() => implementation.run('', { hyphens: '0' }), /hyphens.*must be "true" or "false"/)
})
