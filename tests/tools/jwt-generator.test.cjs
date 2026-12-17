/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/jwt-generator/definition.ts')
const implementation = require('../../app/tools/jwt-generator/logic.ts')

test('jwt-generator follows the per-tool contract', () => {
  assert.equal(tool.id, 'jwt-generator')
  assert.equal(tool.href, '/jwt-generator')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/jwt-generator/logic.ts')
const { run: decode } = require('../../app/tools/jwt-decoder/logic.ts')

test('JWT generator creates a compact local HS256 token', async () => {
  const token = await run('{"sub":"demo"}', { secret: '0123456789abcdef0123456789abcdef' })
  assert.equal(token.split('.').length, 3)
  const decoded = JSON.parse(decode(token, {}))
  assert.equal(decoded.header.alg, 'HS256')
  assert.equal(decoded.payload.sub, 'demo')
  assert.equal(Object.hasOwn(decoded.payload, 'iat'), false)
  assert.equal(decoded.security.signatureVerified, false)
})

test('JWT generator requires an explicit secret', async () => {
  await assert.rejects(run('{"sub":"demo"}', {}), /secret.*required/i)
})

test('JWT generator rejects HS256 secrets shorter than 256 UTF-8 bits', async () => {
  await assert.rejects(run('{"sub":"demo"}', { secret: 'short-secret' }), /at least 32 UTF-8 bytes \(256 bits\)/)
  assert.equal((await run('{"sub":"demo"}', { secret: 'é'.repeat(16) })).split('.').length, 3)
})

test('JWT generator rejects integers that JSON number handling would silently round', async () => {
  const secret = '0123456789abcdef0123456789abcdef'
  await assert.rejects(
    run('{"id":9007199254740993}', { secret }),
    /integer outside JavaScript's exact safe-integer range.*use a JSON string/i,
  )

  const token = await run('{"id":9007199254740991}', { secret })
  const decoded = JSON.parse(decode(token, {}))
  assert.equal(decoded.payload.id, Number.MAX_SAFE_INTEGER)
})

test('JWT generator can add an issued-at NumericDate without overwriting claims', async () => {
  const secret = '0123456789abcdef0123456789abcdef'
  const before = Math.floor(Date.now() / 1000)
  const token = await run('{"sub":"demo"}', { secret, includeIssuedAt: 'true', expiresIn: '60' })
  const decoded = JSON.parse(decode(token, {}))
  const after = Math.floor(Date.now() / 1000)

  assert.ok(decoded.payload.iat >= before && decoded.payload.iat <= after)
  assert.equal(decoded.payload.exp, decoded.payload.iat + 60)
  await assert.rejects(
    run('{"iat":123}', { secret, includeIssuedAt: 'true' }),
    /already contains "iat"; remove it or disable/i,
  )
})
