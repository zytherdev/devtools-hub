'use client'

import { useEffect, useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { run } from './logic'

type EtaResult = {
  distance: number
  distanceUnit: string
  speed: number
  speedUnit: string
  departureAt: string
  drivingSeconds: number
  stopCount: number
  stopMinutesEach: number
  stopSeconds: number
  totalSeconds: number
  totalHours: number
  arrivalAt: string
}

type ProgressResult = {
  progressPercent: number
  method: 'elapsed-time' | 'throughput'
  remainingSeconds: number
  estimatedCompletion: string
}

const fieldClass = 'w-full rounded-lg border border-border bg-input p-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus'
const buttonClass = 'min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'
const selectClass = `${fieldClass} appearance-none`

function localDateTimeValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function parseLocalDateTime(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('Choose a valid departure date and time.')
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || localDateTimeValue(date) !== value) {
    throw new Error('Choose a real local departure date and time.')
  }
  return date
}

function durationLabel(seconds: number): string {
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)
  const parts = []
  if (days) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`)
  if (hours) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`)
  if (minutes || parts.length === 0) parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)
  return parts.join(', ')
}

function formatArrival(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(new Date(value))
}

export default function Tool() {
  const [distance, setDistance] = useState('120')
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'mi' | 'nm'>('km')
  const [speed, setSpeed] = useState('80')
  const [speedUnit, setSpeedUnit] = useState<'km/h' | 'mph' | 'knots'>('km/h')
  const [departureAt, setDepartureAt] = useState('')
  const [stopCount, setStopCount] = useState('0')
  const [stopMinutes, setStopMinutes] = useState('15')
  const [result, setResult] = useState<EtaResult | null>(null)
  const [progress, setProgress] = useState('40')
  const [progressMethod, setProgressMethod] = useState<'elapsed' | 'throughput'>('elapsed')
  const [elapsedMinutes, setElapsedMinutes] = useState('120')
  const [throughput, setThroughput] = useState('10')
  const [asOf, setAsOf] = useState('')
  const [progressResult, setProgressResult] = useState<ProgressResult | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const departure = new Date()
      departure.setHours(departure.getHours() + 1, 0, 0, 0)
      setDepartureAt(localDateTimeValue(departure))
      setAsOf(localDateTimeValue(new Date()))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  function invalidateResult() {
    setResult(null)
    setProgressResult(null)
    setError('')
  }

  function calculate() {
    setResult(null)
    setProgressResult(null)
    setError('')
    try {
      const departureIso = parseLocalDateTime(departureAt).toISOString()
      const output = run(JSON.stringify({
        distance: Number(distance), distanceUnit, speed: Number(speed), speedUnit,
        departureAt: departureIso, stopCount: Number(stopCount), stopMinutes: Number(stopMinutes),
      }))
      setResult(JSON.parse(output) as EtaResult)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not estimate the arrival time.')
    }
  }

  function calculateProgress() {
    setProgressResult(null)
    setError('')
    try {
      const asOfIso = parseLocalDateTime(asOf).toISOString()
      const estimate = progressMethod === 'elapsed'
        ? { progress: Number(progress), elapsedMinutes: Number(elapsedMinutes), asOf: asOfIso }
        : { progress: Number(progress), throughputPercentPerHour: Number(throughput), asOf: asOfIso }
      setProgressResult(JSON.parse(run(JSON.stringify(estimate))) as ProgressResult)
      setResult(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not estimate the task completion time.')
    }
  }

  function clearJourney() {
    setDistance('')
    setSpeed('')
    setDepartureAt('')
    setStopCount('0')
    setStopMinutes('15')
    invalidateResult()
  }

  function clearProgress() {
    setProgress('')
    setElapsedMinutes('')
    setThroughput('')
    setAsOf('')
    setProgressResult(null)
    setError('')
  }

  return (
    <div className="space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <form onSubmit={event => { event.preventDefault(); calculate() }}>
          <p className="mb-4 text-sm leading-6 text-secondary">Estimate a journey arrival time from distance, average speed, departure, and planned breaks. Departure and arrival are shown in your local time zone.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="eta-distance" className="mb-2 block text-sm font-semibold text-primary">Journey distance</label>
              <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                <input id="eta-distance" type="number" min="0" step="any" inputMode="decimal" required value={distance} onChange={event => { setDistance(event.target.value); invalidateResult() }} className={fieldClass} aria-describedby="eta-distance-hint" />
                <select id="eta-distance-unit" aria-label="Distance unit" value={distanceUnit} onChange={event => { setDistanceUnit(event.target.value as typeof distanceUnit); invalidateResult() }} className={selectClass}>
                  <option value="km">km</option><option value="mi">miles</option><option value="nm">nautical mi</option>
                </select>
              </div>
              <p id="eta-distance-hint" className="mt-1 text-xs leading-5 text-secondary">Enter the full route distance.</p>
            </div>
            <div>
              <label htmlFor="eta-speed" className="mb-2 block text-sm font-semibold text-primary">Average speed</label>
              <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                <input id="eta-speed" type="number" min="0" step="any" inputMode="decimal" required value={speed} onChange={event => { setSpeed(event.target.value); invalidateResult() }} className={fieldClass} aria-describedby="eta-speed-hint" />
                <select id="eta-speed-unit" aria-label="Speed unit" value={speedUnit} onChange={event => { setSpeedUnit(event.target.value as typeof speedUnit); invalidateResult() }} className={selectClass}>
                  <option value="km/h">km/h</option><option value="mph">mph</option><option value="knots">knots</option>
                </select>
              </div>
              <p id="eta-speed-hint" className="mt-1 text-xs leading-5 text-secondary">Use a realistic average for the whole route.</p>
            </div>
            <div>
              <label htmlFor="eta-departure" className="mb-2 block text-sm font-semibold text-primary">Departure date and time</label>
              <input id="eta-departure" type="datetime-local" required value={departureAt} onChange={event => { setDepartureAt(event.target.value); invalidateResult() }} className={fieldClass} aria-describedby="eta-departure-hint" />
              <p id="eta-departure-hint" className="mt-1 text-xs leading-5 text-secondary">Interpreted in your device’s local time zone.</p>
            </div>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-semibold text-primary">Planned stops</legend>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="eta-stop-count" className="mb-1 block text-xs text-secondary">Number of stops</label>
                  <input id="eta-stop-count" type="number" min="0" max="100" step="1" inputMode="numeric" required value={stopCount} onChange={event => { setStopCount(event.target.value); invalidateResult() }} className={fieldClass} />
                </div>
                <div>
                  <label htmlFor="eta-stop-minutes" className="mb-1 block text-xs text-secondary">Minutes per stop</label>
                  <input id="eta-stop-minutes" type="number" min="0" max="1440" step="any" inputMode="decimal" required value={stopMinutes} onChange={event => { setStopMinutes(event.target.value); invalidateResult() }} className={fieldClass} />
                </div>
              </div>
              <p className="mt-1 text-xs leading-5 text-secondary">Break time is added to the driving time; set stops to 0 to exclude breaks.</p>
            </fieldset>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="submit" className={buttonClass}>Calculate arrival</button>
            <button type="button" onClick={clearJourney} className="min-h-11 rounded-lg border border-border px-4 py-2 text-sm text-primary transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">Clear</button>
          </div>
        </form>
        <details className="mt-5 rounded-xl border border-border bg-panel p-4">
          <summary className="cursor-pointer text-sm font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">Task progress ETA</summary>
          <p className="mt-2 text-sm leading-6 text-secondary">For work in progress: estimate completion from recent elapsed time or a known throughput. This keeps the original task-completion workflow alongside journey planning.</p>
          <form className="mt-4 space-y-4" onSubmit={event => { event.preventDefault(); calculateProgress() }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="eta-progress-percent" className="mb-2 block text-sm font-semibold text-primary">Progress completed (%)</label>
                <input id="eta-progress-percent" type="number" min="0" max="100" step="0.01" inputMode="decimal" required value={progress} onChange={event => { setProgress(event.target.value); setProgressResult(null); setError('') }} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="eta-progress-method" className="mb-2 block text-sm font-semibold text-primary">Estimate method</label>
                <select id="eta-progress-method" value={progressMethod} onChange={event => { setProgressMethod(event.target.value as typeof progressMethod); setProgressResult(null); setError('') }} className={selectClass}>
                  <option value="elapsed">Recent elapsed time</option><option value="throughput">Known throughput per hour</option>
                </select>
              </div>
              {progressMethod === 'elapsed' ? (
                <div>
                  <label htmlFor="eta-elapsed-minutes" className="mb-2 block text-sm font-semibold text-primary">Elapsed time for that progress (minutes)</label>
                  <input id="eta-elapsed-minutes" type="number" min="0" step="0.01" inputMode="decimal" required value={elapsedMinutes} onChange={event => { setElapsedMinutes(event.target.value); setProgressResult(null); setError('') }} className={fieldClass} />
                </div>
              ) : (
                <div>
                  <label htmlFor="eta-throughput" className="mb-2 block text-sm font-semibold text-primary">Throughput (percentage points per hour)</label>
                  <input id="eta-throughput" type="number" min="0" step="0.01" inputMode="decimal" required value={throughput} onChange={event => { setThroughput(event.target.value); setProgressResult(null); setError('') }} className={fieldClass} />
                </div>
              )}
              <div>
                <label htmlFor="eta-progress-as-of" className="mb-2 block text-sm font-semibold text-primary">Reference date and time</label>
                <input id="eta-progress-as-of" type="datetime-local" required value={asOf} onChange={event => { setAsOf(event.target.value); setProgressResult(null); setError('') }} className={fieldClass} aria-describedby="eta-progress-as-of-hint" />
                <p id="eta-progress-as-of-hint" className="mt-1 text-xs leading-5 text-secondary">Interpreted in your device’s local time zone.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={buttonClass}>Estimate task completion</button>
              <button type="button" onClick={clearProgress} className="min-h-11 rounded-lg border border-border px-4 py-2 text-sm text-primary transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">Clear task estimate</button>
            </div>
          </form>
        </details>
        {error && <p className="mt-4 rounded-lg border border-red-300/50 bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300" role="alert">{error}</p>}
      </ToolPanel>

      <ToolPanel className="p-4 sm:p-5">
        <h2 className="mb-3 text-sm font-semibold text-primary">{progressResult ? 'Task completion estimate' : 'Estimated arrival'}</h2>
        {result ? (
          <div aria-live="polite" aria-atomic="true">
            <p className="text-xl font-semibold text-primary sm:text-2xl">{formatArrival(result.arrivalAt)}</p>
            <p className="mt-1 text-sm text-secondary">Total journey: {durationLabel(result.totalSeconds)}</p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Driving time</p>
                <p className="mt-1 text-sm font-semibold text-primary">{durationLabel(result.drivingSeconds)}</p>
              </div>
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Break time</p>
                <p className="mt-1 text-sm font-semibold text-primary">{durationLabel(result.stopSeconds)}</p>
                <p className="mt-1 text-xs text-secondary">{result.stopCount} {result.stopCount === 1 ? 'stop' : 'stops'} · {result.stopMinutesEach} min each</p>
              </div>
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Based on</p>
                <p className="mt-1 text-sm font-semibold text-primary">{result.distance} {result.distanceUnit} at {result.speed} {result.speedUnit}</p>
                <p className="mt-1 text-xs text-secondary">Average speed estimate</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-secondary">This estimate assumes a constant average speed and does not account for traffic, weather, route changes, or unscheduled delays.</p>
          </div>
        ) : progressResult ? (
          <div aria-live="polite" aria-atomic="true">
            <p className="text-xl font-semibold text-primary sm:text-2xl">{formatArrival(progressResult.estimatedCompletion)}</p>
            <p className="mt-1 text-sm text-secondary">Estimated remaining time: {durationLabel(progressResult.remainingSeconds)} · {progressResult.progressPercent}% completed</p>
            <p className="mt-3 text-xs leading-5 text-secondary">Based on {progressResult.method === 'elapsed-time' ? 'elapsed time for the reported progress' : 'the entered throughput'}; actual progress may vary.</p>
          </div>
        ) : (
          <p className="min-h-20 rounded-lg border border-border bg-input-readonly p-4 text-sm text-secondary" aria-live="polite">Enter your route details and calculate to see the estimated arrival and journey duration.</p>
        )}
      </ToolPanel>
    </div>
  )
}
