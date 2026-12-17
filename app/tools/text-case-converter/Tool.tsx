'use client'

import { useMemo, useState } from 'react'
import { CASE_MODES, MAX_INPUT_LENGTH, run, type CaseMode } from './logic'

const MODE_LABELS: Record<CaseMode, string> = {
  camel: 'camelCase',
  pascal: 'PascalCase',
  snake: 'snake_case',
  kebab: 'kebab-case',
  constant: 'CONSTANT_CASE',
  title: 'Title Case',
  sentence: 'Sentence case',
  lower: 'lowercase',
  upper: 'UPPERCASE',
}

export default function Tool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<CaseMode>('camel')
  const [locale, setLocale] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const codePointCount = useMemo(() => Array.from(input).length, [input])
  const result = useMemo(() => {
    try {
      return { output: run(input, { mode, locale }), error: '' }
    } catch (cause) {
      return { output: '', error: cause instanceof Error ? cause.message : 'Could not convert this text.' }
    }
  }, [input, mode, locale])

  function updateInput(value: string) {
    setInput(value)
    setCopied(false)
    setCopyError('')
  }

  async function copyResult() {
    if (!result.output) return
    try {
      await navigator.clipboard.writeText(result.output)
      setCopied(true)
      setCopyError('')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopyError('Clipboard access was denied by this browser.')
    }
  }

  function clear() {
    updateInput('')
    setCopied(false)
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-labelledby="text-case-controls-heading">
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div className="min-w-52 flex-1">
            <label htmlFor="text-case-mode" id="text-case-controls-heading" className="mb-1.5 block text-sm font-semibold text-primary">Conversion style</label>
            <select
              id="text-case-mode"
              value={mode}
              onChange={event => { setMode(event.target.value as CaseMode); setCopied(false) }}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
            >
              {CASE_MODES.map(caseMode => <option key={caseMode} value={caseMode}>{MODE_LABELS[caseMode]}</option>)}
            </select>
          </div>
          <div className="min-w-52 flex-1">
            <label htmlFor="text-case-locale" className="mb-1.5 block text-sm font-semibold text-primary">Casing locale <span className="font-normal text-secondary">(optional)</span></label>
            <input
              id="text-case-locale"
              type="text"
              value={locale}
              onChange={event => { setLocale(event.target.value); setCopied(false) }}
              placeholder="e.g. tr, az, lt-LT"
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="text-case-locale-help"
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary outline-none placeholder:text-secondary focus-visible:ring-2 focus-visible:ring-[#595be7]"
            />
            <p id="text-case-locale-help" className="mt-1 text-xs text-secondary">Use a BCP 47 tag for language-specific casing; leave blank for default Unicode rules.</p>
          </div>
        </div>

        <label htmlFor="text-case-input" className="mb-1.5 block text-sm font-semibold text-primary">Text to convert</label>
        <textarea
          id="text-case-input"
          value={input}
          onChange={event => updateInput(event.target.value)}
          spellCheck={false}
          placeholder="Type or paste text to convert…"
          className="min-h-44 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-secondary">
          <span>{codePointCount.toLocaleString()} / {MAX_INPUT_LENGTH.toLocaleString()} Unicode code points</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => updateInput('Hello, World! review 2:Text')} className="font-medium text-secondary underline-offset-2 hover:text-primary hover:underline">Load example</button>
            <button type="button" onClick={clear} disabled={!input && !result.error} className="font-medium text-secondary underline-offset-2 hover:text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50">Clear</button>
          </div>
        </div>
      </section>

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="text-case-result-heading" aria-live="polite">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="text-case-result-heading" className="text-sm font-semibold text-primary">Converted text</h2>
          <span className="text-xs text-secondary">{result.output.length.toLocaleString()} characters</span>
        </div>
        <textarea
          id="text-case-output"
          aria-label="Converted text result"
          value={result.output}
          readOnly
          spellCheck={false}
          placeholder="Your converted text appears here as you type…"
          className="min-h-44 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-secondary">Conversion runs locally and updates automatically.</p>
          <button type="button" onClick={copyResult} disabled={!result.output || Boolean(result.error)} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">
            <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />
            {copied ? 'Copied' : 'Copy result'}
          </button>
        </div>
      </section>

      {(result.error || copyError) && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{result.error || copyError}</p>}
      {copied && <p role="status" className="sr-only">Converted text copied to clipboard.</p>}
    </div>
  )
}
