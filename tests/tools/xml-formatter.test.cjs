/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/xml-formatter/definition.ts')
const implementation = require('../../app/tools/xml-formatter/logic.ts')

function withParser(root, callback) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'DOMParser')
  Object.defineProperty(globalThis, 'DOMParser', {
    configurable: true,
    writable: true,
    value: class {
      parseFromString(source, mimeType) {
        assert.equal(mimeType, 'application/xml')
        this.source = source
        return { documentElement: root }
      }
    },
  })
  try {
    return callback()
  } finally {
    if (previous) Object.defineProperty(globalThis, 'DOMParser', previous)
    else delete globalThis.DOMParser
  }
}

const validRoot = { localName: 'root', namespaceURI: null, textContent: '' }

test('xml-formatter follows the per-tool contract', () => {
  assert.equal(tool.id, 'xml-formatter')
  assert.equal(tool.href, '/xml-formatter')
  assert.ok(Object.values(implementation).some(value => typeof value === 'function'))
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

test('pretty-prints element-only content without trimming mixed text', () => {
  const input = '<root><p>Hello <b>world</b> !</p></root>'
  const output = withParser(validRoot, () => implementation.run(input, {}))
  assert.equal(output, '<root>\n  <p>Hello <b>world</b> !</p>\n</root>')
})

test('keeps quoted greater-than signs and CDATA markup intact', () => {
  const input = '<root><value test="1 > 0"><![CDATA[a < b > c]]></value></root>'
  const output = withParser(validRoot, () => implementation.run(input, {}))
  assert.equal(output, '<root>\n  <value test="1 > 0"><![CDATA[a < b > c]]></value>\n</root>')
})

test('formats Unicode element names and keeps a DOCTYPE internal subset together', () => {
  const input = '<!DOCTYPE π [<!ELEMENT π (葉*)><!ELEMENT 葉 EMPTY>]><π><葉/></π>'
  const output = withParser(validRoot, () => implementation.run(input, {}))
  assert.equal(output, '<!DOCTYPE π [<!ELEMENT π (葉*)><!ELEMENT 葉 EMPTY>]>\n<π>\n  <葉/>\n</π>')
})

test('does not mistake a nested parsererror-named element for a parse failure', () => {
  const input = '<root><parsererror>valid document content</parsererror></root>'
  const output = withParser(validRoot, () => implementation.run(input, {}))
  assert.equal(output, '<root>\n  <parsererror>valid document content</parsererror>\n</root>')
})

test('reports a browser parsererror document', () => {
  const root = {
    localName: 'parsererror',
    namespaceURI: 'http://www.mozilla.org/newlayout/xml/parsererror.xml',
    textContent: ' XML parse failed  near line 1 ',
  }
  assert.throws(() => withParser(root, () => implementation.run('<broken>', {})), /XML parse failed near line 1/)
})

test('normalizes inter-element indentation but preserves xml:space content', () => {
  const input = '<root>\n <a/>\n <b/>\n</root>'
  const output = withParser(validRoot, () => implementation.run(input, {}))
  assert.equal(output, '<root>\n  <a/>\n  <b/>\n</root>')

  const preserved = '<root xml:space="preserve">\n <a/>\n</root>'
  assert.equal(withParser(validRoot, () => implementation.run(preserved, {})), preserved)
})

test('rejects blank and oversized inputs before formatting', () => {
  assert.throws(() => implementation.run('  ', {}), /Paste XML data/)
  assert.throws(() => implementation.run('x'.repeat(1_000_001), {}), /1,000,000-character limit/)
})

test('supports selectable indentation widths and rejects invalid options', () => {
  assert.equal(tool.defaultOptions.indentSize, '2')
  const input = '<root><branch><leaf/></branch></root>'
  const output = withParser(validRoot, () => implementation.run(input, { indentSize: '4' }))
  assert.equal(output, '<root>\n    <branch>\n        <leaf/>\n    </branch>\n</root>')

  assert.throws(() => implementation.run(input, { indentSize: '5' }), /Indent size must be 1, 2, 3, 4, 6, or 8 spaces/)
  assert.throws(() => implementation.run(input, { minify: 'true' }), /Unknown option: minify/)
})
