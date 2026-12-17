/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/html-encoder/definition.ts')
const implementation = require('../../app/tools/html-encoder/logic.ts')

test('html-encoder follows the per-tool contract', () => {
  assert.equal(tool.id, 'html-encoder')
  assert.equal(tool.href, '/html-encoder')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/html-encoder/logic.ts')

test('HTML entity encoder escapes markup delimiters and decodes supported references', () => {
  const encoded = run('A & <"\'>', { operation: 'encode' })
  assert.equal(encoded, 'A &amp; &lt;&quot;&#39;&gt;')
  assert.equal(run('A &amp; &#x1F642;', { operation: 'decode' }), 'A & 🙂')
})

test('HTML entity encoder can emit decimal or hexadecimal references instead of named entities', () => {
  const input = `© & <"'>` + String.fromCodePoint(0x1f642)
  assert.equal(run(input, { operation: 'encode', entityStyle: 'decimal' }), '© &#38; &#60;&#34;&#39;&#62;🙂')
  assert.equal(run(input, { operation: 'encode', entityStyle: 'hex' }), '© &#x26; &#x3C;&#x22;&#x27;&#x3E;🙂')
  assert.equal(run('é🙂', { operation: 'encode', entityStyle: 'decimal', encodeNonAscii: 'true' }), '&#233;&#128578;')
  assert.equal(run('é🙂', { operation: 'encode', entityStyle: 'hex', encodeNonAscii: 'true' }), '&#xE9;&#x1F642;')
})

test('HTML entity encoder rejects unsupported output styles and decode-only-inapplicable settings', () => {
  assert.throws(() => run('<', { operation: 'encode', entityStyle: 'octal' }), /entityStyle.*named.*decimal.*hex/i)
  assert.throws(() => run('&lt;', { operation: 'decode', entityStyle: 'hex' }), /applies only to encode/i)
})

test('HTML entity decoder replaces invalid numeric code points and remaps legacy C1 references', () => {
  assert.equal(run('&#0;|&#xD800;|&#1114112;|&#999999999999999999999999;', { operation: 'decode' }), '�|�|�|�')
  assert.equal(run('&#128;|&#130;|&#x9F;|&#129;', { operation: 'decode' }), '€|‚|Ÿ|\u0081')
})

test('HTML entity decoder does not let an unknown named reference swallow a later entity', () => {
  assert.equal(run('&unknown&copy;', { operation: 'decode' }), '&unknown©')
  assert.equal(run('&unknown text &amp;', { operation: 'decode' }), '&unknown text &')
})
