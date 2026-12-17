/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/php-json-converter/definition.ts')
const { run } = require('../../app/tools/php-json-converter/logic.ts')

const defaults = { direction: 'php-to-json', format: 'auto', indent: '2' }

test('php-json-converter follows the per-tool contract and describes supported directions', () => {
  assert.equal(tool.id, 'php-json-converter')
  assert.equal(tool.href, '/php-json-converter')
  assert.equal(tool.status, 'implemented')
  assert.match(tool.description, /JSON.*PHP|PHP.*JSON/)
  assert.equal(tool.defaultOptions.direction, 'php-to-json')
  assert.equal(typeof run, 'function')
})

test('PHP array literals convert to JSON and repeated PHP keys retain PHP replacement semantics', () => {
  const output = run('array("name" => "Ada", "active" => true, "roles" => array("editor", "admin"))', defaults)
  assert.deepEqual(JSON.parse(output), { name: 'Ada', active: true, roles: ['editor', 'admin'] })

  const repeated = run('array("name" => "first", "other" => 1, "name" => "last")', defaults)
  assert.deepEqual(JSON.parse(repeated), { name: 'last', other: 1 })
})

test('PHP JSON_FORCE_OBJECT converts numeric lists and empty arrays to objects recursively', () => {
  const source = 'array(1, array(), array("child" => array(2, 3)))'
  const output = run(source, { ...defaults, format: 'array', forceObject: 'true' })
  assert.deepEqual(JSON.parse(output), { '0': 1, '1': {}, '2': { child: { '0': 2, '1': 3 } } })

  // With the option disabled, retain the regular array/list representation.
  assert.deepEqual(JSON.parse(run(source, { ...defaults, format: 'array' })), [1, [], { child: [2, 3] }])
  assert.throws(() => run(source, { ...defaults, forceObject: 'yes' }), /Invalid option "forceObject"/)
})

test('PHP serialized scalar and array data convert with UTF-8 byte-count validation', () => {
  const serialized = 'a:2:{s:4:"name";s:6:"é🙂";s:5:"items";a:2:{i:0;b:1;i:1;N;}}'
  assert.deepEqual(JSON.parse(run(serialized, { ...defaults, format: 'serialized' })), { name: 'é🙂', items: [true, null] })
  assert.throws(() => run('s:1:"é";', { ...defaults, format: 'serialized' }), /byte length|UTF-8/)
  assert.throws(() => run('a:2:{i:0;s:1:"a";i:0;s:1:"b";}', { ...defaults, format: 'serialized' }), /Duplicate serialized array key/)
})

test('JSON values convert to escaped PHP array literals and round-trip as data', () => {
  const source = '{"text":"quote \\" slash \\\\ dollar $ line\\n tab\\t nul\\u0000","list":[1,true,null,{"k":"café"}]}'
  const expected = JSON.parse(source)
  const php = run(source, { direction: 'json-to-php', indent: '2' })
  assert.match(php, /\\\$/)
  assert.match(php, /\\x00/)
  assert.deepEqual(JSON.parse(run(php, { ...defaults, format: 'array' })), expected)

  const compact = run('[1,"x"]', { direction: 'json-to-php', indent: '0' })
  assert.equal(compact, 'array(1, "x")')
})

test('JSON-to-PHP preserves dangerous-looking object keys without prototype mutation', () => {
  const php = run('{"__proto__":{"polluted":true},"constructor":"literal"}', { direction: 'json-to-php' })
  assert.deepEqual(JSON.parse(run(php, { ...defaults, format: 'array' })), JSON.parse('{"__proto__":{"polluted":true},"constructor":"literal"}'))
  assert.equal({}.polluted, undefined)
})

test('unsupported code, malformed input, duplicate JSON keys, and unsafe integers fail explicitly', () => {
  assert.throws(() => run('<?php system("id");', defaults), /Unsupported|Invalid|expected/i)
  assert.throws(() => run('array("x" => $value)', defaults), /Variables and references/)
  assert.throws(() => run('O:8:"stdClass":0:{}', { ...defaults, format: 'serialized' }), /explicitly unsupported/)
  assert.throws(() => run('{"x":1,}', { direction: 'json-to-php' }), /JSON|Expected/)
  assert.throws(() => run('{"x":1,"x":2}', { direction: 'json-to-php' }), /Duplicate JSON object key/)
  assert.throws(() => run('9007199254740992', { direction: 'json-to-php' }), /safe integer range/)
  assert.throws(() => run('array(9007199254740992)', defaults), /safe integer range/)
})

test('direction and formatting options are validated and input/depth limits are enforced', () => {
  assert.throws(() => run('[]', { direction: 'unknown' }), /Invalid option "direction"/)
  assert.throws(() => run('[]', { direction: 'json-to-php', indent: '9' }), /Invalid option "indent"/)
  assert.throws(() => run('[]', { direction: 'json-to-php', format: 'unknown' }), /Invalid option "format"/)
  assert.throws(() => run('x'.repeat(2_000_001), defaults), /Input exceeds/)
  const tooDeepJson = `${'['.repeat(66)}0${']'.repeat(66)}`
  assert.throws(() => run(tooDeepJson, { direction: 'json-to-php' }), /nesting depth limit/)
  const tooDeepPhp = `${'array('.repeat(66)}0${')'.repeat(66)}`
  assert.throws(() => run(tooDeepPhp, { ...defaults, format: 'array' }), /nesting depth limit/)
})
