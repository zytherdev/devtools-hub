'use client'
import { useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { run } from './logic'

const fieldClass = 'w-full rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus'
const buttonClass = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'
const checkboxClass = 'h-4 w-4 rounded border-border accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'

type DateDifferenceResult = {
  start: string
  end: string
  direction: 'forward' | 'backward' | 'same'
  calendarDifference: { years: number; months: number; days: number; hours: number; minutes: number; seconds: number; milliseconds: number }
  elapsedMilliseconds: number
  elapsedDays: number
  dayCount: { includesEndDate: boolean; calendarDays: number; weekdays: number; weekendDays: number }
}

function plural(value: number, singular: string, pluralForm = `${singular}s`) {
  return `${value} ${value === 1 ? singular : pluralForm}`
}

export default function Tool() {
  const [start, setStart] = useState('2024-02-29')
  const [end, setEnd] = useState('2025-03-01')
  const [includeEndDate, setIncludeEndDate] = useState(false)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const result = output ? JSON.parse(output) as DateDifferenceResult : null
  const startInvalid = error.startsWith('Start')
  const endInvalid = error.startsWith('End')
  const startDescription = startInvalid ? 'date-difference-format-hint date-difference-error' : 'date-difference-format-hint'
  const endDescription = endInvalid ? 'date-difference-format-hint date-difference-error' : 'date-difference-format-hint'

  function calculate() {
    setError('')
    setOutput('')
    try {
      setOutput(run(JSON.stringify({ start, end }), { includeEndDate: String(includeEndDate) }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not calculate this date difference.')
    }
  }

  function clear() {
    setStart('')
    setEnd('')
    setIncludeEndDate(false)
    setOutput('')
    setError('')
  }

  function updateStart(value: string) {
    setStart(value)
    setOutput('')
    setError('')
  }

  function updateEnd(value: string) {
    setEnd(value)
    setOutput('')
    setError('')
  }

  return (
    <div className="space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <form
          onSubmit={event => {
            event.preventDefault()
            calculate()
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="date-difference-start" className="mb-2 block text-sm font-semibold text-primary">Start date or date-time</label>
              <input
                id="date-difference-start"
                value={start}
                onChange={event => updateStart(event.target.value)}
                className={fieldClass}
                autoComplete="off"
                spellCheck={false}
                placeholder="2024-02-29 or 2024-02-29T12:00:00Z"
                aria-describedby={startDescription}
                aria-invalid={startInvalid || undefined}
              />
            </div>
            <div>
              <label htmlFor="date-difference-end" className="mb-2 block text-sm font-semibold text-primary">End date or date-time</label>
              <input
                id="date-difference-end"
                value={end}
                onChange={event => updateEnd(event.target.value)}
                className={fieldClass}
                autoComplete="off"
                spellCheck={false}
                placeholder="2025-03-01 or 2025-03-01T12:00:00-04:00"
                aria-describedby={endDescription}
                aria-invalid={endInvalid || undefined}
              />
            </div>
          </div>
          <p id="date-difference-format-hint" className="mt-3 text-xs leading-5 text-secondary">
            Date-only values mean midnight UTC. Date-times require seconds and an explicit Z or ±HH:MM offset and are normalized to UTC; local time-zone and locale parsing are not used.
          </p>
          <div className="mt-4 rounded-lg border border-border bg-input-readonly p-3">
            <label htmlFor="date-difference-include-end" className="flex cursor-pointer items-start gap-3 text-sm font-medium text-primary">
              <input
                id="date-difference-include-end"
                type="checkbox"
                checked={includeEndDate}
                onChange={event => {
                  setIncludeEndDate(event.target.checked)
                  setOutput('')
                  setError('')
                }}
                className={`${checkboxClass} mt-0.5 shrink-0`}
                aria-describedby="date-difference-inclusive-hint"
              />
              <span>Include the end date in the day count</span>
            </label>
            <p id="date-difference-inclusive-hint" className="ml-7 mt-1 text-xs leading-5 text-secondary">
              Adds the final UTC calendar date to the calendar, weekday, and weekend totals. The years/months/time duration stays unchanged.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className={buttonClass}>Calculate difference</button>
            <button type="button" onClick={clear} className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">Clear</button>
          </div>
        </form>
        {error && <p id="date-difference-error" className="mt-4 rounded-lg border border-red-300/50 bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300" role="alert">{error}</p>}
      </ToolPanel>
      <ToolPanel className="p-4 sm:p-5">
        <h2 className="mb-3 text-sm font-semibold text-primary">Difference result</h2>
        {result ? (
          <div aria-live="polite" aria-atomic="true">
            <p className="mb-3 text-sm text-secondary">
              {result.direction === 'same' ? 'The two endpoints represent the same instant.' : `From ${result.start} to ${result.end} (${result.direction}).`}
            </p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Calendar duration</p>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {plural(result.calendarDifference.years, 'year')} · {plural(result.calendarDifference.months, 'month')} · {plural(result.calendarDifference.days, 'day')}
                </p>
                <p className="mt-1 text-xs text-secondary">
                  {plural(result.calendarDifference.hours, 'hour')} · {plural(result.calendarDifference.minutes, 'minute')} · {plural(result.calendarDifference.seconds, 'second')}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Calendar dates counted{result.dayCount.includesEndDate ? ' · inclusive' : ''}</p>
                <p className="mt-1 text-lg font-semibold text-primary">{result.dayCount.calendarDays}</p>
              </div>
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Weekdays · weekends</p>
                <p className="mt-1 text-sm font-semibold text-primary">{result.dayCount.weekdays} · {result.dayCount.weekendDays}</p>
              </div>
              <div className="rounded-lg border border-border bg-input-readonly p-3">
                <p className="text-xs text-secondary">Elapsed time</p>
                <p className="mt-1 text-lg font-semibold text-primary">{result.elapsedDays.toLocaleString()} days</p>
                <p className="text-xs text-secondary">{result.elapsedMilliseconds.toLocaleString()} milliseconds</p>
              </div>
            </div>
            <details className="mt-4">
              <summary className="w-fit cursor-pointer rounded text-sm text-secondary underline decoration-border underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">View exact JSON result</summary>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-input-readonly p-4 font-mono text-xs leading-5 text-primary">{output}</pre>
            </details>
          </div>
        ) : (
          <p className="min-h-20 rounded-lg border border-border bg-input-readonly p-4 text-sm text-secondary" aria-live="polite">Calculate to see the calendar duration, counted dates, weekdays, weekends, and elapsed time.</p>
        )}
      </ToolPanel>
    </div>
  )
}
