/* eslint-disable @typescript-eslint/no-require-imports */
require('../register-ts.cjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { tool } = require('../../app/tools/benchmark-tool/definition.ts')
const implementation = require('../../app/tools/benchmark-tool/logic.ts')
const uiSource = fs.readFileSync(path.join(__dirname, '../../app/tools/benchmark-tool/Tool.tsx'), 'utf8')
const logicSource = fs.readFileSync(path.join(__dirname, '../../app/tools/benchmark-tool/logic.ts'), 'utf8')

test('benchmark-tool is implemented with dedicated benchmark controls and results', () => {
  assert.equal(tool.id, 'benchmark-tool')
  assert.equal(tool.href, '/benchmark-tool')
  assert.equal(tool.status, 'implemented')
  assert.equal(tool.badge, '')
  assert.equal(tool.exampleInput, 'array-map')
  assert.equal(typeof implementation.run, 'function')
  assert.doesNotMatch(uiSource, /UniversalTool|<textarea/)
  assert.match(uiSource, /JavaScript workload/)
  assert.match(uiSource, /Measured samples/)
  assert.match(uiSource, /Individual sample times/)
  assert.match(uiSource, /aria-describedby/)
})

test('each fixed workload returns bounded timing and summary metrics', () => {
  for (const suite of implementation.BENCHMARK_SUITES) {
    const result = JSON.parse(implementation.run(suite.id, { iterations: '20', samples: '3' }))
    assert.equal(result.suite.id, suite.id)
    assert.equal(result.iterationsPerSample, 20)
    assert.equal(result.sampleCount, 3)
    assert.equal(result.sampleTimesMs.length, 3)
    assert.ok(result.sampleTimesMs.every(value => Number.isFinite(value) && value >= 0))
    assert.ok(Number.isFinite(result.minimumMs))
    assert.ok(Number.isFinite(result.medianMs))
    assert.ok(Number.isFinite(result.meanMs))
    assert.ok(Number.isFinite(result.maximumMs))
    assert.ok(Number.isFinite(result.sampleStandardDeviationMs))
    assert.ok(Number.isFinite(result.coefficientOfVariationPercent))
    assert.ok(['low-variation', 'high-variation'].includes(result.variationAssessment))
    assert.ok(Number.isSafeInteger(result.operationsPerSecond) && result.operationsPerSecond > 0)
    assert.ok(Number.isSafeInteger(result.checksum))
    assert.match(result.note, /results vary/i)
  }
})

test('runner reports sample spread and marks a single sample as insufficient for variation', () => {
  const performanceObject = globalThis.performance
  const originalNowDescriptor = Object.getOwnPropertyDescriptor(performanceObject, 'now')
  const runWithTimes = times => {
    let call = 0
    Object.defineProperty(performanceObject, 'now', {
      configurable: true,
      value: () => times[call++],
    })
    return implementation.runBenchmark('string-assembly', { iterations: '1000', samples: String(times.length / 2) })
  }

  try {
    const lowSpread = runWithTimes([0, 10, 10, 20, 20, 30])
    assert.equal(lowSpread.sampleStandardDeviationMs, 0)
    assert.equal(lowSpread.coefficientOfVariationPercent, 0)
    assert.equal(lowSpread.variationAssessment, 'low-variation')

    const highSpread = runWithTimes([0, 9, 9, 19, 19, 30])
    assert.equal(highSpread.sampleStandardDeviationMs, 1)
    assert.equal(highSpread.coefficientOfVariationPercent, 10)
    assert.equal(highSpread.variationAssessment, 'high-variation')

    const singleSample = runWithTimes([0, 10])
    assert.equal(singleSample.sampleStandardDeviationMs, null)
    assert.equal(singleSample.coefficientOfVariationPercent, null)
    assert.equal(singleSample.variationAssessment, 'insufficient-samples')
  } finally {
    if (originalNowDescriptor) Object.defineProperty(performanceObject, 'now', originalNowDescriptor)
    else delete performanceObject.now
  }
})

test('array map/reduce checksum includes every mapped array value in warmup and samples', () => {
  const iterations = 20
  const samples = 3
  const result = implementation.runBenchmark('array-map', { iterations: String(iterations), samples: String(samples) })
  const calls = result.warmupIterations + iterations * samples
  assert.equal(result.checksum, calls * 16_512)
})

test('runner uses defaults and honors inclusive iteration and sample boundaries', () => {
  const defaults = implementation.runBenchmark('map-lookup')
  assert.equal(defaults.iterationsPerSample, implementation.DEFAULT_ITERATIONS)
  assert.equal(defaults.sampleCount, implementation.DEFAULT_SAMPLES)
  assert.equal(defaults.sampleTimesMs.length, implementation.DEFAULT_SAMPLES)
  assert.equal(implementation.runBenchmark('string-assembly', { iterations: '1', samples: '1' }).iterationsPerSample, 1)
  const maximum = implementation.runBenchmark('array-map', { iterations: String(implementation.MAX_ITERATIONS), samples: String(implementation.MAX_SAMPLES) })
  assert.equal(maximum.iterationsPerSample, implementation.MAX_ITERATIONS)
  assert.equal(maximum.sampleCount, implementation.MAX_SAMPLES)
})

test('runner rejects unknown suites, unsupported options, invalid strings, and out-of-range values', () => {
  assert.throws(() => implementation.runBenchmark('unknown'), /Unknown suite/)
  assert.throws(() => implementation.runBenchmark('x'.repeat(implementation.MAX_SUITE_ID_LENGTH + 1)), /Suite ID must be/)
  assert.throws(() => implementation.runBenchmark(null), /Choose a benchmark suite/)
  assert.throws(() => implementation.runBenchmark('array-map', null), /plain object/)
  assert.throws(() => implementation.runBenchmark('array-map', { arbitrary: 'value' }), /Unsupported option/)
  assert.throws(() => implementation.runBenchmark('array-map', { iterations: '0' }), /Iterations must be/)
  assert.throws(() => implementation.runBenchmark('array-map', { iterations: '10001' }), /Iterations must be/)
  assert.throws(() => implementation.runBenchmark('array-map', { iterations: '1.5' }), /Iterations must be/)
  assert.throws(() => implementation.runBenchmark('array-map', { samples: '10' }), /Samples must be/)
  assert.throws(() => implementation.runBenchmark('array-map', { samples: 2 }), /Samples must be/)
})

test('runner rejects timer measurements that cannot support a safe operations-per-second estimate', () => {
  const performanceObject = globalThis.performance
  const originalNowDescriptor = Object.getOwnPropertyDescriptor(performanceObject, 'now')
  const lowResolutionTimers = [
    () => 1,
    (() => {
      let call = 0
      return () => (call++ % 2 === 0 ? 1 : 1 + Number.EPSILON)
    })(),
  ]

  try {
    for (const now of lowResolutionTimers) {
      Object.defineProperty(performanceObject, 'now', { configurable: true, value: now })
      assert.throws(
        () => implementation.runBenchmark('string-assembly', { iterations: '1', samples: '1' }),
        /Timer resolution is too low.*Increase iterations/i,
      )
    }
  } finally {
    if (originalNowDescriptor) Object.defineProperty(performanceObject, 'now', originalNowDescriptor)
    else delete performanceObject.now
  }
})

test('benchmark workloads never evaluate user code or perform network requests', () => {
  assert.doesNotMatch(logicSource, /\beval\s*\(|new\s+Function\s*\(|\bfetch\s*\(/)
  assert.match(logicSource, /does not benchmark API endpoints or user-supplied code/)
  assert.doesNotMatch(uiSource, /UniversalTool/)
})
