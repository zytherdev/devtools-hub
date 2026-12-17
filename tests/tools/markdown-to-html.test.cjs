/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/markdown-to-html/definition.ts')
const implementation = require('../../app/tools/markdown-to-html/logic.ts')

test('markdown-to-html follows the per-tool contract', () => {
  assert.equal(tool.id, 'markdown-to-html')
  assert.equal(tool.href, '/markdown-to-html')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

const { run } = require('../../app/tools/markdown-to-html/logic.ts')

test('Markdown converter renders structure while escaping raw HTML', () => {
  const output = run('# Hello\n\n**safe** <script>alert(1)</script>', {})
  assert.match(output, /<h1>Hello<\/h1>/)
  assert.match(output, /<strong>safe<\/strong>/)
  assert.match(output, /&lt;script&gt;/)
  assert.doesNotMatch(output, /<script>/)
})

test('Markdown converter groups soft-wrapped prose and keeps explicit hard line breaks', () => {
  const output = run('First line\nsecond line  \nthird line\\\nfourth line\n\nNext paragraph', {})
  assert.equal(output, '<p>First line\nsecond line<br>\nthird line<br>\nfourth line</p>\n<p>Next paragraph</p>')
  assert.equal((output.match(/<p>/g) || []).length, 2)
})

test('Markdown links allow supported destinations and neutralize ambiguous or unsafe URLs', () => {
  const output = run([
    '[web](https://example.com/path?a=1&b=2)',
    '[local](/docs/start)',
    '[anchor](#section)',
    '[mail](mailto:help@example.com)',
    '[protocol-relative](//example.com/path)',
    '[backslash](/\\\\example.com/path)',
    '[script](javascript:alert(1))',
    '[credentials](https://user:pass@example.com/)'
  ].join('\n'), {})

  assert.match(output, /href="https:\/\/example\.com\/path\?a=1&amp;b=2"/)
  assert.match(output, /href="\/docs\/start"/)
  assert.match(output, /href="#section"/)
  assert.match(output, /href="mailto:help@example\.com"/)
  assert.equal((output.match(/href="#"/g) || []).length, 4)
  assert.doesNotMatch(output, /href="\/\/example\.com/)
})

test('Markdown converter enforces its documented maximum input length', () => {
  assert.doesNotThrow(() => run('x'.repeat(200_000), {}))
  assert.throws(() => run('x'.repeat(200_001), {}), /maximum input is 200,000 characters/i)
})
