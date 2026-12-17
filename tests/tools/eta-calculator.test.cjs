/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const { tool } = require('../../app/tools/eta-calculator/definition.ts')
const implementation = require('../../app/tools/eta-calculator/logic.ts')

const calculate = value => JSON.parse(implementation.run(JSON.stringify(value)))
const base = {
  distance: 120,
  distanceUnit: 'km',
  speed: 80,
  speedUnit: 'km/h',
  departureAt: '2026-01-01T12:00:00.000Z',
  stopCount: 0,
  stopMinutes: 15,
}

test('eta-calculator exposes a dedicated travel-planning interface and journey example', () => {
  assert.equal(tool.id, 'eta-calculator')
  assert.equal(tool.href, '/eta-calculator')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.badge, '')
  assert.match(tool.description, /journey arrival time or task completion/)
  assert.match(tool.exampleInput, /"distanceUnit": "km"/)
  assert.equal(typeof implementation.run, 'function')
  const ui = fs.readFileSync('app/tools/eta-calculator/Tool.tsx', 'utf8')
  assert.match(ui, /type="datetime-local"/)
  assert.match(ui, /htmlFor="eta-distance"/)
  assert.match(ui, /Calculate arrival/)
  assert.match(ui, /Task progress ETA/)
  assert.match(ui, /throughputPercentPerHour/)
  assert.doesNotMatch(ui, /UniversalTool/)
})

test('calculates driving duration, planned breaks, and arrival across a date boundary', () => {
  const result = calculate({ ...base, stopCount: 2 })
  assert.equal(result.drivingSeconds, 5_400)
  assert.equal(result.stopSeconds, 1_800)
  assert.equal(result.totalSeconds, 7_200)
  assert.equal(result.totalHours, 2)
  assert.equal(result.departureAt, '2026-01-01T12:00:00.000Z')
  assert.equal(result.arrivalAt, '2026-01-01T14:00:00.000Z')
})

test('converts nautical miles and knots consistently using one nautical mile per hour per knot', () => {
  const result = calculate({
    ...base,
    distance: 100,
    distanceUnit: 'nm',
    speed: 10,
    speedUnit: 'knots',
    stopCount: 0,
  })
  assert.equal(result.drivingSeconds, 36_000)
  assert.equal(result.arrivalAt, '2026-01-01T22:00:00.000Z')
  const converted = calculate({ ...base, distance: 185.2, distanceUnit: 'km', speed: 18.52, speedUnit: 'km/h' })
  assert.equal(converted.drivingSeconds, 36_000)
})

test('supports miles and miles per hour and treats zero stops as no added break time', () => {
  const result = calculate({ ...base, distance: 60, distanceUnit: 'mi', speed: 60, speedUnit: 'mph' })
  assert.equal(result.drivingSeconds, 3_600)
  assert.equal(result.stopSeconds, 0)
  assert.equal(result.arrivalAt, '2026-01-01T13:00:00.000Z')
})

test('validates required fields, supported units, numeric ranges, stops, timestamps, and options', () => {
  const invalid = [
    { ...base, distance: 0 },
    { ...base, distance: '120' },
    { ...base, distanceUnit: 'meters' },
    { ...base, speed: 0 },
    { ...base, speedUnit: 'm/s' },
    { ...base, stopCount: 1.5 },
    { ...base, stopCount: 101 },
    { ...base, stopMinutes: -1 },
    { ...base, departureAt: '2026-02-30T12:00:00.000Z' },
    { ...base, extra: true },
  ]
  for (const value of invalid) assert.throws(() => implementation.run(JSON.stringify(value)))
  assert.throws(() => implementation.run(JSON.stringify({ ...base, stopCount: undefined })), /stopCount is required/)
  assert.throws(() => implementation.run(JSON.stringify(base), { format: 'short' }), /does not accept options/)
  assert.throws(() => implementation.run(' '.repeat(2001)), /1 to 2000 characters/)
})

test('rounds calculated driving time to a whole second and rejects estimates beyond 100 years', () => {
  const rounded = calculate({ ...base, distance: 0.00015, speed: 1, stopCount: 0 })
  assert.equal(rounded.drivingSeconds, 1)
  assert.equal(rounded.arrivalAt, '2026-01-01T12:00:01.000Z')
  assert.throws(() => implementation.run(JSON.stringify({ ...base, distance: 10_000_000, speed: 0.01, stopCount: 0 })), /no more than 100 years/)
})

test('preserves legacy task-progress ETA with elapsed-time and throughput methods', () => {
  const elapsed = calculate({ progress: 40, elapsedMinutes: 120, asOf: '2026-01-01T12:00:00Z' })
  assert.equal(elapsed.method, 'elapsed-time')
  assert.equal(elapsed.remainingSeconds, 10_800)
  assert.equal(elapsed.estimatedCompletion, '2026-01-01T15:00:00.000Z')

  const throughput = calculate({ progress: 40, throughputPercentPerHour: 10, asOf: '2026-01-01T12:00:00Z' })
  assert.equal(throughput.method, 'throughput')
  assert.equal(throughput.remainingSeconds, 21_600)
  assert.equal(throughput.estimatedCompletion, '2026-01-01T18:00:00.000Z')
})

test('validates progress ETA input and handles complete progress without remaining time', () => {
  assert.throws(() => implementation.run(JSON.stringify({ progress: 40, asOf: '2026-01-01T12:00:00Z' })), /exactly one/i)
  assert.throws(() => implementation.run(JSON.stringify({ progress: 0, elapsedMinutes: 120, asOf: '2026-01-01T12:00:00Z' })), /greater than 0/i)
  assert.throws(() => implementation.run(JSON.stringify({ progress: 101, throughputPercentPerHour: 10, asOf: '2026-01-01T12:00:00Z' })), /from 0 to 100/i)
  const complete = calculate({ progress: 100, throughputPercentPerHour: 10, asOf: '2026-01-01T12:00:00Z' })
  assert.equal(complete.remainingSeconds, 0)
  assert.equal(complete.estimatedCompletion, '2026-01-01T12:00:00.000Z')
})
