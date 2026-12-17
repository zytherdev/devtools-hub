/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const YAML = require('yaml')
const { tool } = require('../../app/tools/yaml-formatter/definition.ts')
const { run } = require('../../app/tools/yaml-formatter/logic.ts')

const defaultOptions = { indent: '2', sortKeys: 'false' }

test('yaml-formatter follows the per-tool contract', () => {
  assert.equal(tool.id, 'yaml-formatter')
  assert.equal(tool.href, '/yaml-formatter')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof run, 'function')
})

test('formats valid YAML and sorts keys recursively when requested', () => {
  const output = run('z: 1\na:\n  z: 3\n  b: 2', { indent: '2', sortKeys: 'true' })
  assert.deepEqual(YAML.parse(output), { a: { b: 2, z: 3 }, z: 1 })
  assert.ok(output.indexOf('a:') < output.indexOf('z:'))
  assert.ok(output.indexOf('b:') < output.indexOf('z: 3'))
})

test('rejects duplicate mapping keys and multiple YAML documents', () => {
  assert.throws(() => run('key: one\nkey: two', defaultOptions), /Map keys must be unique/i)
  assert.throws(() => run('first: true\n---\nsecond: true', defaultOptions), /multiple documents/i)
})

test('validates indentation and sort-key options rather than passing unsafe values through', () => {
  for (const indent of ['0', '-1', '1.5', '9', '1000000']) {
    assert.throws(() => run('key: value', { indent, sortKeys: 'false' }), /indent must be a whole number/i)
  }
  assert.throws(() => run('key: value', { indent: '2', sortKeys: 'yes' }), /sort keys must be either true or false/i)
  assert.equal(run('key: value', {}), 'key: value\n')
})

test('rejects oversized input and excessive alias expansion with actionable errors', () => {
  assert.throws(() => run('x'.repeat(1_000_001), defaultOptions), /input is too large/i)
  const aliases = Array(101).fill('*base').join(', ')
  const source = `base: &base [value]\nitems: [${aliases}]\n`
  assert.throws(() => run(source, defaultOptions), /could not resolve YAML data safely: excessive alias count/i)
})

test('sorts cyclic aliases without recursion overflow and preserves the YAML graph', () => {
  const output = run('z: 1\nloop: &loop [*loop]', { indent: '2', sortKeys: 'true' })
  const value = YAML.parse(output)
  assert.equal(value.loop[0], value.loop)
  assert.ok(output.indexOf('loop:') < output.indexOf('z:'))
})

test('preserves YAML comments and anchor aliases while sorting nested mappings safely', () => {
  const source = '# service settings\nz: &shared\n  nested:\n    zed: 1\n    alpha: 2\na: *shared\n'
  const output = run(source, { indent: '2', sortKeys: 'true' })
  const formatted = YAML.parseDocument(output)
  assert.deepEqual(formatted.errors, [])
  assert.match(output, /# service settings/)
  assert.match(output, /z: &shared/)
  assert.match(output, /a: \*shared/)
  assert.ok(output.indexOf('z: &shared') < output.indexOf('a: *shared'), 'anchor declaration stays before its alias')
  assert.ok(output.indexOf('alpha: 2') < output.indexOf('zed: 1'), 'nested mapping keys are sorted')
  const value = YAML.parse(output)
  assert.equal(value.a, value.z)
})

test('uses a dedicated YAML interface with labeled formatter controls instead of generic options JSON', () => {
  const fs = require('node:fs')
  const ui = fs.readFileSync('app/tools/yaml-formatter/Tool.tsx', 'utf8')
  const dedicatedUi = fs.readFileSync('app/tools/yaml-formatter/YamlFormatter.tsx', 'utf8')
  assert.doesNotMatch(ui, /UniversalTool/)
  assert.match(dedicatedUi, /htmlFor="yaml-indent"/)
  assert.match(dedicatedUi, /htmlFor="yaml-sort-keys"/)
  assert.match(dedicatedUi, /htmlFor="yaml-input"/)
  assert.match(dedicatedUi, /htmlFor="yaml-output"/)
  assert.doesNotMatch(dedicatedUi, /Options \(JSON\)/)
})
