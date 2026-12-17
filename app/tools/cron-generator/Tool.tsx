'use client'

import { useState, type FormEvent } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { tool } from './definition'
import { run } from './logic'

const fields = [
  { key: 'minute', label: 'Minute', bounds: '0–59', example: '*/15' },
  { key: 'hour', label: 'Hour', bounds: '0–23', example: '9-17' },
  { key: 'dayOfMonth', label: 'Day of month', bounds: '1–31', example: '1,15' },
  { key: 'month', label: 'Month', bounds: '1–12', example: '*' },
  { key: 'dayOfWeek', label: 'Day of week', bounds: '0–7', example: '1-5' },
] as const
const focusClass = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'

export default function Tool() {
  const [values, setValues] = useState<Record<string, string>>(tool.defaultOptions)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCopied(false)
    try {
      setResult(run('', values))
      setError('')
    } catch (cause) {
      setResult('')
      setError(cause instanceof Error ? cause.message : 'Could not generate this schedule.')
    }
  }

  async function copyExpression() {
    const expression = result.match(/^Cron expression: (.+)$/m)?.[1]
    if (!expression) return
    try {
      await navigator.clipboard.writeText(expression)
      setCopied(true)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <form onSubmit={generate} className="space-y-5" noValidate>
          <div>
            <h2 className="font-semibold text-primary">Build a five-field schedule</h2>
            <p className="mt-1 text-sm text-secondary">Enter a number, comma-separated list, range, wildcard, or step for each cron field.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {fields.map(field => (
              <div key={field.key} className="min-w-0">
                <label htmlFor={`cron-${field.key}`} className="mb-1.5 block text-sm font-medium text-primary">{field.label}</label>
                <input
                  id={`cron-${field.key}`}
                  name={field.key}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={128}
                  value={values[field.key]}
                  onChange={event => {
                    setValues(current => ({ ...current, [field.key]: event.target.value }))
                    setResult('')
                    setCopied(false)
                  }}
                  aria-describedby={`cron-${field.key}-help`}
                  aria-invalid={Boolean(error)}
                  className={`min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-primary ${focusClass}`}
                />
                <p id={`cron-${field.key}-help`} className="mt-1 text-xs text-secondary">{field.bounds} · e.g. {field.example}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-secondary">Sunday may be written as 0 or 7. When both date fields are restricted, traditional cron uses OR matching.</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={`min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 ${focusClass}`}>
              Generate schedule
            </button>
            <button
              type="button"
              onClick={() => {
                setValues(tool.defaultOptions)
                setResult('')
                setError('')
                setCopied(false)
              }}
              className={`min-h-11 rounded-lg border border-border px-4 py-2 text-sm text-primary transition hover:bg-hover ${focusClass}`}
            >
              Reset fields
            </button>
          </div>
        </form>
      </ToolPanel>

      {error && <p role="alert" className="rounded-lg border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      {result && (
        <ToolPanel className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-primary">Generated schedule</h2>
            <button type="button" onClick={copyExpression} className={`rounded-lg border border-border px-3 py-2 text-sm text-primary transition hover:bg-hover ${focusClass}`}>
              {copied ? 'Copied expression' : 'Copy expression'}
            </button>
          </div>
          <pre aria-live="polite" className="mt-4 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary">{result}</pre>
          <p className="mt-3 text-xs text-secondary">Upcoming times are shown in UTC; the cron daemon normally uses its configured timezone. Check your host timezone before deployment.</p>
        </ToolPanel>
      )}
      {!result && !error && <p role="status" className="text-sm text-secondary">Schedule previews are calculated locally when you generate them.</p>}
    </div>
  )
}
