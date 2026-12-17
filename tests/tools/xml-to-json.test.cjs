/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/xml-to-json/definition.ts')
const implementation = require('../../app/tools/xml-to-json/logic.ts')

const ELEMENT_NODE = 1
const TEXT_NODE = 3
const CDATA_SECTION_NODE = 4

function makeElement(tagName, { attributes = {}, children = [], text = '', namespaceURI = null, nodeType = ELEMENT_NODE } = {}) {
  const element = {
    tagName,
    localName: tagName.includes(':') ? tagName.split(':').at(-1) : tagName,
    namespaceURI,
    nodeType,
    attributes: Object.entries(attributes).map(([name, value]) => ({ name, value })),
    children,
    childNodes: [],
    textContent: text,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null
    },
  }
  if (text) element.childNodes.push({ nodeType: TEXT_NODE, textContent: text })
  element.childNodes.push(...children)
  return element
}

function withDomParser(fixtures, callback) {
  const oldParser = global.DOMParser
  const oldNode = global.Node
  global.Node = { ELEMENT_NODE, TEXT_NODE, CDATA_SECTION_NODE }
  global.DOMParser = class {
    parseFromString(source) {
      const root = fixtures[source]
      if (!root) throw new Error(`Unexpected test XML: ${source}`)
      return { documentElement: root }
    }
  }
  try {
    callback()
  } finally {
    if (oldParser === undefined) delete global.DOMParser
    else global.DOMParser = oldParser
    if (oldNode === undefined) delete global.Node
    else global.Node = oldNode
  }
}

test('xml-to-json follows the per-tool contract', () => {
  assert.equal(tool.id, 'xml-to-json')
  assert.equal(tool.href, '/xml-to-json')
  assert.equal(typeof implementation.run, 'function')
  assert.ok(['implemented', 'planned'].includes(tool.status))
  if (tool.status === 'planned') assert.throws(() => implementation.run('', {}), /planned but not implemented/i)
})

test('converts attributes, text leaves and repeated sibling elements', () => {
  const item1 = makeElement('item', { attributes: { id: '1' }, children: [makeElement('name', { text: 'DevTools' })] })
  const item2 = makeElement('item', { attributes: { id: '2' }, children: [makeElement('name', { text: 'Hub' })] })
  const root = makeElement('catalog', { children: [item1, item2] })
  withDomParser({ sample: root }, () => {
    assert.deepEqual(JSON.parse(implementation.run('sample', {})), {
      catalog: { item: [{ '@id': '1', name: 'DevTools' }, { '@id': '2', name: 'Hub' }] },
    })
  })
})

test('preserves whitespace under xml:space preserve and resets it under default', () => {
  const preserved = makeElement('preserved', {
    attributes: { 'xml:space': 'preserve' },
    children: [makeElement('line', { text: '  ', children: [makeElement('b', { text: 'bold' })] })],
  })
  const reset = makeElement('default', {
    attributes: { 'xml:space': 'preserve' },
    children: [makeElement('section', {
      attributes: { 'xml:space': 'default' },
      children: [makeElement('line', { text: '  ', children: [makeElement('b', { text: 'bold' })] })],
    })],
  })
  withDomParser({ preserved, reset }, () => {
    assert.deepEqual(JSON.parse(implementation.run('preserved', {})), {
      preserved: {
        '@xml:space': 'preserve',
        line: { '#text': '  ', b: 'bold' },
      },
    })
    assert.deepEqual(JSON.parse(implementation.run('reset', {})), {
      default: {
        '@xml:space': 'preserve',
        section: { '@xml:space': 'default', line: { b: 'bold' } },
      },
    })
  })
})

test('preserves an element literally named __proto__ as JSON data', () => {
  const root = makeElement('root', { children: [makeElement('__proto__', { text: 'ordinary value' })] })
  withDomParser({ sample: root }, () => {
    const output = JSON.parse(implementation.run('sample', {}))
    assert.equal(Object.hasOwn(output.root, '__proto__'), true)
    assert.equal(output.root.__proto__, 'ordinary value')
  })
})

test('accepts valid XML with a root named parsererror', () => {
  const root = makeElement('parsererror', { text: 'valid user content' })
  withDomParser({ sample: root }, () => {
    assert.deepEqual(JSON.parse(implementation.run('sample', {})), { parsererror: 'valid user content' })
  })
})

test('reports a browser parser error instead of converting its diagnostic element', () => {
  const parserError = makeElement('parsererror', {
    text: 'Malformed XML near line 2',
    namespaceURI: 'http://www.mozilla.org/newlayout/xml/parsererror.xml',
  })
  withDomParser({ broken: parserError }, () => {
    assert.throws(() => implementation.run('broken', {}), /Malformed XML near line 2/)
  })
})

test('rejects DTD declarations before parsing', () => {
  assert.throws(
    () => implementation.run('<!DOCTYPE root [<!ENTITY x "unsafe">]><root>&x;</root>', {}),
    /DOCTYPE declarations are not supported/,
  )
})

test('rejects oversized and empty inputs with actionable messages', () => {
  assert.throws(() => implementation.run('   ', {}), /Paste XML data/)
  assert.throws(() => implementation.run(`<root>${'x'.repeat(1_000_000)}</root>`, {}), /input is too large/)
})

test('rejects documents that exceed the nesting limit', () => {
  let root = makeElement('leaf', { text: 'x' })
  for (let i = 0; i < 256; i += 1) root = makeElement(`n${i}`, { children: [root] })
  withDomParser({ deep: root }, () => {
    assert.throws(() => implementation.run('deep', {}), /nesting is too deep/)
  })
})
