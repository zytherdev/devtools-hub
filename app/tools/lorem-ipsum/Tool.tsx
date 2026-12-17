'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { tool } from './definition'
import { run } from './logic'

type OutputFormat = 'paragraphs' | 'single' | 'html'
type OutputUnit = 'paragraphs' | 'sentences' | 'words'
type GeneratorOptions = {
  unit: OutputUnit
  count: string
  sentencesPerParagraph: string
  wordsPerSentence: string
  format: OutputFormat
}

const INITIAL_OPTIONS: GeneratorOptions = {
  unit: 'paragraphs',
  count: tool.defaultOptions.paragraphs,
  sentencesPerParagraph: tool.defaultOptions.sentencesPerParagraph,
  wordsPerSentence: tool.defaultOptions.wordsPerSentence,
  format: 'paragraphs',
}

const DETAIL_FIELDS = [
  { key: 'sentencesPerParagraph', label: 'Sentences per paragraph', min: 1, max: 20, help: '1–20 sentences in each paragraph', showFor: 'paragraphs' },
  { key: 'wordsPerSentence', label: 'Words per sentence', min: 3, max: 50, help: '3–50 words in each sentence', showFor: 'not-words' },
] as const

export default function Tool() {
  const [options, setOptions] = useState<GeneratorOptions>(INITIAL_OPTIONS)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Choose the amount and format, then generate your placeholder text.')
  const [copied, setCopied] = useState(false)

  function updateOption(key: keyof GeneratorOptions, value: string) {
    setOptions(current => ({ ...current, [key]: value }))
    setOutput('')
    setError('')
    setCopied(false)
    setStatus('Settings changed. Generate again to update the result.')
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setCopied(false)
    try {
      const result = run('', options)
      setOutput(result)
      setStatus(`Generated ${options.count} ${options.unit}${options.format === 'html' ? ' in HTML format' : ''}.`)
    } catch (cause) {
      setOutput('')
      const message = cause instanceof Error ? cause.message : 'Could not generate placeholder text.'
      setError(message)
      setStatus('Generation failed. Check the values and try again.')
    }
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      setStatus('Generated text copied to the clipboard.')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser. You can still select and copy the result below.')
      setStatus('Could not access the clipboard.')
    }
  }

  function downloadOutput() {
    if (!output) return
    const extension = options.format === 'html' ? 'html' : 'txt'
    const mime = options.format === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8'
    const url = URL.createObjectURL(new Blob([output], { type: mime }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.${extension}`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function reset() {
    setOptions(INITIAL_OPTIONS)
    setOutput('')
    setError('')
    setCopied(false)
    setStatus('Settings reset. Choose the amount and format, then generate your placeholder text.')
  }

  const plainOutput = output.replace(/<\/?p>/g, '')
  const wordCount = plainOutput.trim() ? plainOutput.trim().split(/\s+/).length : 0
  const sentenceCount = (plainOutput.match(/\./g) ?? []).length
  const countLabel = options.unit === 'paragraphs' ? 'paragraphs' : options.unit
  const countMaximum = options.unit === 'paragraphs' ? 50 : options.unit === 'sentences' ? 1000 : 10000

  return (
    <div className="space-y-4">
      <form onSubmit={generate} className="tool-panel space-y-5 p-4 sm:p-5" aria-labelledby="lorem-settings-heading">
        <div>
          <h2 id="lorem-settings-heading" className="text-base font-semibold text-primary">Text settings</h2>
          <p className="mt-1 text-sm text-secondary">No input text is needed. Choose how much placeholder copy to generate.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="lorem-unit" className="mb-1.5 block text-sm font-medium text-primary">Generate by</label>
            <select
              id="lorem-unit"
              value={options.unit}
              onChange={event => updateOption('unit', event.currentTarget.value as OutputUnit)}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            >
              <option value="paragraphs">Paragraphs</option>
              <option value="sentences">Sentences</option>
              <option value="words">Words</option>
            </select>
          </div>
          <div>
            <label htmlFor="lorem-count" className="mb-1.5 block text-sm font-medium text-primary">Number of {countLabel}</label>
            <input
              id="lorem-count"
              type="number"
              inputMode="numeric"
              min="1"
              max={countMaximum}
              step="1"
              value={options.count}
              onChange={event => updateOption('count', event.currentTarget.value)}
              aria-describedby="lorem-count-help"
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            />
            <p id="lorem-count-help" className="mt-1 text-xs text-secondary">1–{countMaximum.toLocaleString()} {countLabel}</p>
          </div>
          {DETAIL_FIELDS.filter(field => field.showFor === options.unit || (field.showFor === 'not-words' && options.unit !== 'words')).map(field => (
            <div key={field.key}>
              <label htmlFor={`lorem-${field.key}`} className="mb-1.5 block text-sm font-medium text-primary">{field.label}</label>
              <input
                id={`lorem-${field.key}`}
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                step="1"
                value={options[field.key]}
                onChange={event => updateOption(field.key, event.currentTarget.value)}
                aria-describedby={`lorem-${field.key}-help`}
                className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
              />
              <p id={`lorem-${field.key}-help`} className="mt-1 text-xs text-secondary">{field.help}</p>
            </div>
          ))}
          <div>
            <label htmlFor="lorem-format" className="mb-1.5 block text-sm font-medium text-primary">Output format</label>
            <select
              id="lorem-format"
              value={options.format}
              onChange={event => updateOption('format', event.currentTarget.value as OutputFormat)}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            >
              <option value="paragraphs">Plain text paragraphs</option>
              <option value="single">One continuous block</option>
              <option value="html">HTML paragraphs (&lt;p&gt;)</option>
            </select>
            <p className="mt-1 text-xs text-secondary">HTML mode wraps each paragraph in a &lt;p&gt; element.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Generate text</button>
          <button type="button" onClick={reset} className="btn btn-outline min-h-11 px-4 text-sm">Reset</button>
          <span className="text-xs text-secondary">Generated locally in your browser.</span>
        </div>
      </form>

      <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="lorem-result-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="lorem-result-heading" className="text-base font-semibold text-primary">Generated text</h2>
          <span role="status" aria-live="polite" className="text-xs text-secondary">{output ? `${wordCount.toLocaleString()} words · ${sentenceCount.toLocaleString()} sentences · ${output.length.toLocaleString()} characters` : 'No text generated yet'}</span>
        </div>
        <textarea
          id="lorem-output"
          value={output}
          readOnly
          spellCheck={false}
          aria-label="Generated Lorem Ipsum text"
          placeholder="Your placeholder text will appear here…"
          className="min-h-64 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none sm:min-h-80"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copyOutput()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy text'}</button>
          <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download {options.format === 'html' ? 'HTML' : 'TXT'}</button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p role="status" aria-live="polite" className="sr-only">{status}</p>
    </div>
  )
}
