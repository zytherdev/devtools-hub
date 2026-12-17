/* eslint-disable @typescript-eslint/no-require-imports */
const { readFileSync } = require('node:fs')
const path = require('node:path')
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const { tool } = require('../../app/tools/date-difference/definition.ts')
const { run } = require('../../app/tools/date-difference/logic.ts')
const toolSource = readFileSync(path.join(__dirname, '../../app/tools/date-difference/Tool.tsx'), 'utf8')

function calculate(start, end, options = {}) {
  return JSON.parse(run(JSON.stringify({ start, end }), options))
}

test('date-difference is implemented and exposes the dynamic route metadata', () => {
  assert.equal(tool.id, 'date-difference')
  assert.equal(tool.href, '/date-difference')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.badge, '')
  assert.deepEqual(tool.defaultOptions, { includeEndDate: 'false' })
})

test('the UI supports keyboard submission and clears stale results when either date changes', () => {
  assert.match(toolSource, /<form[\s\S]*?onSubmit=\{event => \{\s*event\.preventDefault\(\)\s*calculate\(\)/)
  assert.match(toolSource, /<button type="submit"/)
  assert.match(toolSource, /id="date-difference-include-end"[\s\S]*?type="checkbox"[\s\S]*?checked=\{includeEndDate\}/)
  assert.match(toolSource, /run\(JSON\.stringify\(\{ start, end \}\), \{ includeEndDate: String\(includeEndDate\) \}\)/)
  assert.match(toolSource, /function updateStart\(value: string\) \{\s*setStart\(value\)\s*setOutput\(''\)\s*setError\(''\)\s*\}/)
  assert.match(toolSource, /function updateEnd\(value: string\) \{\s*setEnd\(value\)\s*setOutput\(''\)\s*setError\(''\)\s*\}/)
  assert.match(toolSource, /aria-invalid=\{startInvalid \|\| undefined\}/)
  assert.match(toolSource, /aria-invalid=\{endInvalid \|\| undefined\}/)
  assert.match(toolSource, /aria-describedby=\{startDescription\}/)
  assert.match(toolSource, /aria-describedby=\{endDescription\}/)
  assert.match(toolSource, /id="date-difference-error"[^>]*role="alert"/)
})

test('date-only inputs mean UTC midnight and produce calendar plus elapsed units', () => {
  const result = calculate('2024-01-31', '2024-03-01')
  assert.equal(result.direction, 'forward')
  assert.equal(result.start, '2024-01-31T00:00:00.000Z')
  assert.deepEqual(result.calendarDifference, {
    years: 0, months: 1, days: 1, hours: 0, minutes: 0, seconds: 0, milliseconds: 0,
  })
  assert.equal(result.elapsedMilliseconds, 30 * 24 * 60 * 60 * 1000)
  assert.deepEqual(result.dayCount, { includesEndDate: false, calendarDays: 30, weekdays: 22, weekendDays: 8 })
})

test('inclusive day counting adds the end calendar date to calendar, weekday, and weekend totals', () => {
  const exclusive = calculate('2024-03-01', '2024-03-05')
  const inclusive = calculate('2024-03-01', '2024-03-05', { includeEndDate: 'true' })
  assert.deepEqual(exclusive.dayCount, { includesEndDate: false, calendarDays: 4, weekdays: 2, weekendDays: 2 })
  assert.deepEqual(inclusive.dayCount, { includesEndDate: true, calendarDays: 5, weekdays: 3, weekendDays: 2 })
  assert.deepEqual(inclusive.calendarDifference, exclusive.calendarDifference)
  assert.throws(() => calculate('2024-03-01', '2024-03-05', { includeEndDate: 'yes' }), /boolean/i)
})

test('offset date-times are normalized to UTC before comparison', () => {
  const result = calculate('2024-06-01T12:00:00+02:00', '2024-06-01T11:00:00Z')
  assert.equal(result.start, '2024-06-01T10:00:00.000Z')
  assert.equal(result.direction, 'forward')
  assert.deepEqual(result.calendarDifference, {
    years: 0, months: 0, days: 0, hours: 1, minutes: 0, seconds: 0, milliseconds: 0,
  })
})

test('leap-day year addition clamps to the last day of February', () => {
  const result = calculate('2020-02-29', '2021-02-28')
  assert.deepEqual(result.calendarDifference, {
    years: 1, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0,
  })
})

test('reversed endpoints retain their order and report the absolute calendar difference', () => {
  const result = calculate('2025-03-01', '2024-02-29')
  assert.equal(result.direction, 'backward')
  assert.deepEqual(result.calendarDifference, {
    years: 1, months: 0, days: 1, hours: 0, minutes: 0, seconds: 0, milliseconds: 0,
  })
})

test('same instants with distinct offsets produce a zero difference', () => {
  const result = calculate('2024-01-01T00:00:00Z', '2023-12-31T19:00:00-05:00')
  assert.equal(result.direction, 'same')
  assert.equal(result.elapsedMilliseconds, 0)
})

test('invalid JSON shapes, dates, times, offsets, and unsupported options are rejected', () => {
  assert.throws(() => run('{', {}), /valid JSON/i)
  assert.throws(() => run('[]', {}), /JSON object/i)
  assert.throws(() => run('{"start":"2024-01-01"}', {}), /exactly/i)
  assert.throws(() => run('{"start":"2024-01-01","end":"2024-01-02","other":1}', {}), /exactly/i)
  assert.throws(() => calculate('2023-02-29', '2023-03-01'), /invalid calendar date/i)
  assert.throws(() => calculate('2024-01-01T24:00:00Z', '2024-01-02'), /invalid time/i)
  assert.throws(() => calculate('2024-01-01T00:00:00', '2024-01-02'), /YYYY-MM-DD/i)
  assert.throws(() => calculate('2024-01-01T00:00:00+14:01', '2024-01-02'), /invalid UTC offset/i)
  assert.throws(() => calculate('January 1, 2024', '2024-01-02'), /YYYY-MM-DD/i)
  assert.throws(() => run('{"start":"2024-01-01","end":"2024-01-02"}', { format: 'text' }), /only accepts/i)
})

test('input size and maximum date span are bounded', () => {
  assert.throws(() => run(' '.repeat(257), {}), /256 characters/i)
  assert.throws(() => calculate('1900-01-01', '2001-01-01'), /must not exceed 100 years/i)
  const edge = calculate('2000-01-01', '2100-01-01')
  assert.equal(edge.calendarDifference.years, 100)
})
