'use client'

import { useState, type FormEvent } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import {
  BENCHMARK_SUITES,
  DEFAULT_ITERATIONS,
  DEFAULT_SAMPLES,
  HIGH_VARIATION_THRESHOLD_PERCENT,
  MAX_ITERATIONS,
  MAX_SAMPLES,
  MIN_ITERATIONS,
  MIN_SAMPLES,
  runBenchmark,
  type BenchmarkResult,
  type BenchmarkSuiteId,
} from './logic'

const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus'
const focusClass = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'

function formatMs(value: number): string {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 3 })} ms`
}

export default function Tool() {
  const [suiteId, setSuiteId] = useState<BenchmarkSuiteId>('array-map')
  const [iterations, setIterations] = useState(String(DEFAULT_ITERATIONS))
  const [samples, setSamples] = useState(String(DEFAULT_SAMPLES))
  const [result, setResult] = useState<BenchmarkResult | null>(null)
  const [error, setError] = useState('')

  function clearResult() {
    setResult(null)
    setError('')
  }

  function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResult(null)
    setError('')
    try {
      setResult(runBenchmark(suiteId, { iterations, samples }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not run this benchmark.')
    }
  }

  const selectedSuite = BENCHMARK_SUITES.find(suite => suite.id === suiteId)!
  const maximumSampleMs = result ? Math.max(...result.sampleTimesMs, 0.001) : 1
  const variationLabel = result?.variationAssessment === 'high-variation'
    ? 'High observed spread'
    : result?.variationAssessment === 'low-variation'
      ? 'Low observed spread'
      : 'More samples needed'

  return (
    <div className="space-y-5">
      <ToolPanel>
        <form onSubmit={handleRun} className="space-y-5" aria-label="Browser-local benchmark controls">
          <div>
            <label htmlFor="benchmark-suite" className="block text-sm font-semibold text-primary">JavaScript workload</label>
            <select
              id="benchmark-suite"
              value={suiteId}
              onChange={event => { setSuiteId(event.target.value as BenchmarkSuiteId); clearResult() }}
              className={fieldClass}
              aria-describedby="benchmark-suite-description"
            >
              {BENCHMARK_SUITES.map(suite => <option key={suite.id} value={suite.id}>{suite.name}</option>)}
            </select>
            <p id="benchmark-suite-description" className="mt-2 text-sm leading-6 text-secondary">{selectedSuite.description} The fixed workload runs locally; no code or API request is submitted.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="benchmark-iterations" className="block text-sm font-semibold text-primary">Operations in each sample</label>
              <input
                id="benchmark-iterations"
                type="number"
                inputMode="numeric"
                min={MIN_ITERATIONS}
                max={MAX_ITERATIONS}
                step={1}
                required
                value={iterations}
                onChange={event => { setIterations(event.target.value); clearResult() }}
                className={fieldClass}
                aria-describedby="benchmark-iterations-hint"
              />
              <p id="benchmark-iterations-hint" className="mt-1.5 text-xs text-secondary">{MIN_ITERATIONS.toLocaleString()}–{MAX_ITERATIONS.toLocaleString()} operations; increase this if timer precision is too low.</p>
            </div>
            <div>
              <label htmlFor="benchmark-samples" className="block text-sm font-semibold text-primary">Measured samples</label>
              <input
                id="benchmark-samples"
                type="number"
                inputMode="numeric"
                min={MIN_SAMPLES}
                max={MAX_SAMPLES}
                step={1}
                required
                value={samples}
                onChange={event => { setSamples(event.target.value); clearResult() }}
                className={fieldClass}
                aria-describedby="benchmark-samples-hint"
              />
              <p id="benchmark-samples-hint" className="mt-1.5 text-xs text-secondary">{MIN_SAMPLES}–{MAX_SAMPLES} timed samples, after a bounded warm-up.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={`min-h-11 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 ${focusClass}`}>
              <i className="fa-solid fa-play mr-2" aria-hidden="true" />Run benchmark
            </button>
            <p className="text-xs text-secondary">Runs up to {MAX_ITERATIONS.toLocaleString()} × {MAX_SAMPLES} bounded operations.</p>
          </div>
        </form>
      </ToolPanel>

      {error && <p role="alert" className="rounded-lg border border-red-300/60 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      {result && (
        <section aria-labelledby="benchmark-results-heading" aria-live="polite" className="space-y-4">
          <ToolPanel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="benchmark-results-heading" className="text-lg font-semibold text-primary">{result.suite.name}</h2>
                <p className="mt-1 text-sm text-secondary">{result.iterationsPerSample.toLocaleString()} operations per sample · {result.sampleCount} samples · {result.warmupIterations} warm-up operations</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${result.variationAssessment === 'high-variation' ? 'border-amber-400/60 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200' : 'border-border bg-input text-secondary'}`}>
                {variationLabel}
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-input/40 p-3"><dt className="text-xs text-secondary">Median sample</dt><dd className="mt-1 font-mono text-lg font-semibold text-primary">{formatMs(result.medianMs)}</dd></div>
              <div className="rounded-lg border border-border bg-input/40 p-3"><dt className="text-xs text-secondary">Median throughput</dt><dd className="mt-1 font-mono text-lg font-semibold text-primary">{result.operationsPerSecond.toLocaleString()} <span className="text-xs font-normal">ops/s</span></dd></div>
              <div className="rounded-lg border border-border bg-input/40 p-3"><dt className="text-xs text-secondary">Coefficient of variation</dt><dd className="mt-1 font-mono text-lg font-semibold text-primary">{result.coefficientOfVariationPercent === null ? '—' : `${result.coefficientOfVariationPercent}%`}</dd></div>
            </dl>
            <p className="mt-3 text-xs leading-5 text-secondary">
              {result.sampleStandardDeviationMs === null
                ? 'One sample is not enough to estimate spread. Run at least two samples to see variability.'
                : `Sample standard deviation: ${formatMs(result.sampleStandardDeviationMs)}. A spread above ${HIGH_VARIATION_THRESHOLD_PERCENT}% is flagged for review, not treated as a pass/fail result.`}
            </p>
          </ToolPanel>

          <ToolPanel>
            <h3 className="font-semibold text-primary">Individual sample times</h3>
            <p className="mt-1 text-xs text-secondary">Each bar is scaled to the slowest sample in this run; lower times are faster.</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[20rem] text-left text-sm">
                <caption className="sr-only">Measured elapsed time for each benchmark sample</caption>
                <thead className="border-b border-border text-xs text-secondary">
                  <tr><th scope="col" className="py-2 pr-3 font-medium">Sample</th><th scope="col" className="w-full py-2 pr-3 font-medium">Relative time</th><th scope="col" className="py-2 text-right font-medium">Elapsed</th></tr>
                </thead>
                <tbody>
                  {result.sampleTimesMs.map((duration, index) => (
                    <tr key={index} className="border-b border-border last:border-0">
                      <th scope="row" className="whitespace-nowrap py-2.5 pr-3 font-medium text-primary">{index + 1}</th>
                      <td className="w-full py-2.5 pr-3"><div className="h-2 rounded-full bg-input"><div aria-hidden="true" className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(1, (duration / maximumSampleMs) * 100)}%` }} /></div></td>
                      <td className="whitespace-nowrap py-2.5 text-right font-mono text-primary">{formatMs(duration)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 rounded-lg border border-border bg-input/40 px-3 py-2 text-xs leading-5 text-secondary">{result.note}</p>
          </ToolPanel>
        </section>
      )}
    </div>
  )
}
