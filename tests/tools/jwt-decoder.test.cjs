/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/jwt-decoder/definition.ts')
const implementation = require('../../app/tools/jwt-decoder/logic.ts')

test('jwt-decoder follows the per-tool contract', () => {
  assert.equal(tool.id, 'jwt-decoder')
  assert.equal(tool.href, '/jwt-decoder')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/jwt-decoder/logic.ts')

test('JWT decoder marks data untrusted and redacts credential-like claims', () => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ sub: 'demo', password: 'do-not-show' })).toString('base64url')
  const decoded = JSON.parse(run(`${header}.${payload}.AA`, {}))
  assert.equal(decoded.header.alg, 'HS256')
  assert.equal(decoded.payload.sub, 'demo')
  assert.equal(decoded.payload.password, '[REDACTED]')
  assert.equal(decoded.security.signatureVerified, false)
  assert.equal(decoded.security.trusted, false)
})

test('JWT decoder provides an informational NumericDate breakdown for registered time claims', () => {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ exp: now - 1, nbf: now + 60, iat: now + 3600 })).toString('base64url')
  const decoded = JSON.parse(run(`${header}.${payload}.AA`, {}))

  assert.equal(decoded.claimAnalysis.temporal.exp.status, 'expired')
  assert.equal(decoded.claimAnalysis.temporal.exp.timestamp, new Date((now - 1) * 1000).toISOString())
  assert.equal(decoded.claimAnalysis.temporal.nbf.status, 'not-yet-valid')
  assert.equal(decoded.claimAnalysis.temporal.iat.status, 'future-issued')
  assert.match(decoded.claimAnalysis.evaluatedAt, /^\d{4}-\d\d-\d\dT/)
  assert.match(decoded.claimAnalysis.note, /informational snapshot only/i)
  assert.equal(decoded.security.signatureVerified, false)
})

test('JWT decoder labels malformed and unrenderable NumericDate claims instead of treating them as valid', () => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ exp: 'tomorrow', nbf: null, iat: 1e20 })).toString('base64url')
  const decoded = JSON.parse(run(`${header}.${payload}.AA`, {}))

  assert.equal(decoded.claimAnalysis.temporal.exp.status, 'invalid')
  assert.equal(decoded.claimAnalysis.temporal.nbf.status, 'invalid')
  assert.equal(decoded.claimAnalysis.temporal.iat.status, 'out-of-range')
  assert.equal(decoded.claimAnalysis.temporal.iat.timestamp, null)
})

test('JWT decoder rejects malformed compact tokens', () => {
  assert.throws(() => run('not-a-jwt', {}), /expected exactly three/i)
})

test('JWT decoder requires an empty signature for alg=none', () => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ sub: 'demo' })).toString('base64url')

  assert.throws(() => run(`${header}.${payload}.AA`, {}), /alg "none" must have an empty signature/i)

  const decoded = JSON.parse(run(`${header}.${payload}.`, {}))
  assert.equal(decoded.signature.present, false)
  assert.equal(decoded.security.signatureVerified, false)
})
