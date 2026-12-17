/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/json-to-xml/definition.ts')
const { run } = require('../../app/tools/json-to-xml/logic.ts')

test('json-to-xml follows the per-tool contract', () => {
  assert.equal(tool.id, 'json-to-xml')
  assert.equal(tool.href, '/json-to-xml')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof run, 'function')
})

test('JSON to XML escapes scalar text and repeats array element names', () => {
  const output = run('{"name":"A & B <tag>","items":[1,2],"empty":null}', { rootName: 'catalog' })
  assert.equal(output, '<?xml version="1.0" encoding="UTF-8"?>\n<catalog><name>A &amp; B &lt;tag&gt;</name><items>1</items><items>2</items><empty></empty></catalog>')
})

test('maps -property keys to escaped XML attributes and #text to mixed element content', () => {
  const output = run('{"user":{"-id":"A & \\"B\\"","-active":true,"-empty":null,"role":"admin","#text":"Ada <Lovelace>"}}', {})
  assert.equal(output, '<?xml version="1.0" encoding="UTF-8"?>\n<root><user id="A &amp; &quot;B&quot;" active="true" empty=""><role>admin</role>Ada &lt;Lovelace&gt;</user></root>')
  assert.throws(() => run('{"user":{"-bad key":"x"}}', {}), /attribute name.*supported XML name/i)
  assert.throws(() => run('{"user":{"-id":{"nested":1}}}', {}), /attribute.*scalar JSON value/i)
  assert.throws(() => run('{"user":{"#text":["not","scalar"]}}', {}), /#text value.*scalar JSON value/i)
})

test('rejects invalid XML root and property names rather than silently renaming them', () => {
  assert.throws(() => run('{"x":1}', { rootName: '1invalid' }), /root element.*supported XML name/i)
  assert.throws(() => run('{"bad key":1}', {}), /element name.*supported XML name/i)
  assert.throws(() => run('{"prefix:name":1}', {}), /namespaces are not supported/i)
  assert.throws(() => run('{"valid\\n":1}', {}), /element name.*supported XML name/i)
  assert.throws(() => run('{"x":1}', { rootName: 'valid\n' }), /root element.*supported XML name/i)
})

test('rejects XML 1.0-forbidden characters and malformed JSON', () => {
  assert.throws(() => run('{"text":"bad\\u0001value"}', {}), /not allowed in XML 1\.0/i)
  assert.throws(() => run('{"text":"\\ud800"}', {}), /not allowed in XML 1\.0/i)
  assert.throws(() => run('{"count":9007199254740993}', {}), /safe-integer range/i)
  assert.throws(() => run('{"count":1e400}', {}), /finite or safe-integer range/i)
  assert.throws(() => run('{invalid}', {}), SyntaxError)
  assert.throws(() => run('  ', {}), /paste data/i)
})

test('enforces input, nesting, node-count, and output limits', () => {
  assert.throws(() => run(JSON.stringify('x'.repeat(1_048_577)), {}), /maximum size/i)
  assert.throws(() => run(`${'['.repeat(101)}0${']'.repeat(101)}`, {}), /nesting depth/i)
  assert.throws(() => run(`[${Array(100_001).fill('0').join(',')}]`, {}), /100,000 JSON values/i)
  assert.throws(() => run(JSON.stringify({ text: '&'.repeat(850_000) }), {}), /maximum output size/i)
})
