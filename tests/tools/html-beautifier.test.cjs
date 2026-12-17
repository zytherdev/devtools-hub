/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/html-beautifier/definition.ts')
const implementation = require('../../app/tools/html-beautifier/logic.ts')

const { run } = implementation

test('html-beautifier follows the per-tool contract', () => {
  assert.equal(tool.id, 'html-beautifier')
  assert.equal(tool.href, '/html-beautifier')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => run('', {}), /planned but not implemented/i)
})

test('formats nested block markup and rejects empty input', () => {
  const output = run('<main><h1>Tools</h1><p>Ready</p></main>', {})
  assert.match(output, /<main>\n  <h1>Tools<\/h1>\n  <p>Ready<\/p>\n<\/main>/)
  assert.throws(() => run('  ', {}), /Paste HTML/i)
})

test('supports selectable two-space, four-space, and tab indentation', () => {
  const input = '<main><section><p>Ready</p></section></main>'
  assert.equal(run(input), '<main>\n  <section>\n    <p>Ready</p>\n  </section>\n</main>')
  assert.equal(run(input, { indentation: '4' }), '<main>\n    <section>\n        <p>Ready</p>\n    </section>\n</main>')
  assert.equal(run(input, { indentation: 'tab' }), '<main>\n\t<section>\n\t\t<p>Ready</p>\n\t</section>\n</main>')
  assert.throws(() => run(input, { indentation: '3' }), /Indentation must be/i)
  assert.throws(() => run(input, { printWidth: '80' }), /Unknown HTML formatting option/i)
})

test('preserves inline text and whitespace between inline elements', () => {
  const input = '<p>Hello <strong>wide world</strong>! <em>Keep this space</em></p>'
  assert.equal(run(input, {}), input)
})

test('does not split tags at greater-than signs inside quoted attributes', () => {
  const output = run('<section><a title="1 > 0">more</a></section>', {})
  assert.match(output, /<a title="1 > 0">more<\/a>/)
})

test('places the document declaration on its own line', () => {
  assert.equal(run('<!DOCTYPE html><html><body></body></html>', {}), '<!DOCTYPE html>\n<html>\n  <body>\n  </body>\n</html>')
})

test('preserves preformatted and script text while formatting surrounding blocks', () => {
  const script = 'if (a < b) { console.log("x > y"); }'
  const input = `<div><pre>  first\n    second  </pre><script>${script}</script><p>Done</p></div>`
  const output = run(input, {})
  assert.ok(output.includes('<pre>  first\n    second  </pre>'))
  assert.ok(output.includes(`<script>${script}</script>`))
  assert.match(output, /\n  <p>Done<\/p>/)
})

test('rejects inputs and nesting beyond documented limits', () => {
  assert.throws(() => run('x'.repeat(250_001), {}), /250,000 character limit/i)
  const tooDeep = '<div>'.repeat(101) + '</div>'.repeat(101)
  assert.throws(() => run(tooDeep, {}), /100 level limit/i)
})
