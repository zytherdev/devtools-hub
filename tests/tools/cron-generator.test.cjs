/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/cron-generator/definition.ts')
const implementation = require('../../app/tools/cron-generator/logic.ts')

test('cron-generator follows the per-tool contract and is implemented', () => {
  assert.equal(tool.id, 'cron-generator')
  assert.equal(tool.href, '/cron-generator')
  assert.equal(tool.status, 'implemented')
  assert.equal(typeof implementation.run, 'function')
  assert.equal(typeof implementation.getUpcomingRuns, 'function')
  const ui = require('node:fs').readFileSync('app/tools/cron-generator/Tool.tsx', 'utf8')
  assert.match(ui, /Generate schedule/)
  assert.match(ui, /Copy expression/)
  assert.doesNotMatch(ui, /UniversalTool/)
})

test('builds a five-field weekday schedule and explains its fields', () => {
  const output = implementation.run('', { minute: '0', hour: '9', dayOfMonth: '*', month: '*', dayOfWeek: '1-5' })
  assert.match(output, /Cron expression: 0 9 \* \* 1-5/)
  assert.match(output, /Minute: selected minute\(s\): 0/)
  assert.match(output, /every month/)
  assert.match(output, /OR semantics/)
  assert.match(output, /Next run times \(UTC\):/)
})

test('previews upcoming times in order and applies cron OR matching to restricted day fields', () => {
  const runs = implementation.getUpcomingRuns(
    { minute: '0', hour: '0', dayOfMonth: '1', month: '*', dayOfWeek: '1' },
    new Date('2025-02-01T00:00:00.000Z'),
    5,
  )
  assert.deepEqual(runs, [
    '2025-02-03T00:00:00.000Z',
    '2025-02-10T00:00:00.000Z',
    '2025-02-17T00:00:00.000Z',
    '2025-02-24T00:00:00.000Z',
    '2025-03-01T00:00:00.000Z',
  ])
})

test('previews honor minute steps and report impossible calendar dates without looping forever', () => {
  const hourlyRuns = implementation.getUpcomingRuns(
    { minute: '*/15', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    new Date('2025-01-01T00:07:00.000Z'),
    3,
  )
  assert.deepEqual(hourlyRuns, [
    '2025-01-01T00:15:00.000Z',
    '2025-01-01T00:30:00.000Z',
    '2025-01-01T00:45:00.000Z',
  ])
  assert.deepEqual(implementation.getUpcomingRuns(
    { minute: '30,0', hour: '9,8', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
    new Date('2025-01-01T08:00:00.000Z'),
    3,
  ), [
    '2025-01-01T08:30:00.000Z',
    '2025-01-01T09:00:00.000Z',
    '2025-01-01T09:30:00.000Z',
  ])
  assert.deepEqual(implementation.getUpcomingRuns(
    { minute: '0', hour: '0', dayOfMonth: '30', month: '2', dayOfWeek: '*' },
    new Date('2025-01-01T00:00:00.000Z'),
    1,
  ), [])
})

test('accepts standard lists, ranges, wildcards and steps', () => {
  const output = implementation.run('', { minute: '*/15', hour: '9-17/2', dayOfMonth: '1,15', month: '1-12', dayOfWeek: '1-5' })
  assert.ok(output.includes('Cron expression: */15 9-17/2 1,15 1-12 1-5'))
})

test('accepts positive steps larger than the field span but rejects unsafe step integers', () => {
  const output = implementation.run('', { minute: '*/61', hour: '*/24', dayOfMonth: '1-31/32', month: '*', dayOfWeek: '*' })
  assert.ok(output.includes('Cron expression: */61 */24 1-31/32 * *'))
  assert.throws(() => implementation.run('', { minute: '*/9007199254740992' }), /valid cron syntax/)
})

test('rejects malformed fields, values outside bounds, and invalid options', () => {
  const cases = [
    { minute: '60' }, { hour: '24' }, { dayOfMonth: '0' }, { month: '13' }, { dayOfWeek: '8' },
    { minute: '1,,2' }, { minute: '*/0' }, { hour: '9-3' }, { month: 'jan' }, { dayOfWeek: '1/2' },
  ]
  for (const options of cases) assert.throws(() => implementation.run('', options))
  assert.throws(() => implementation.run('', { extra: '*' }), /Unknown option/)
  assert.throws(() => implementation.run('0 9 * * *', {}), /does not accept input text/)
})
