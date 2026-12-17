'use client'

import { useState, type KeyboardEvent } from 'react'
import { runTool } from '@/app/lib/tools/toolEngine'
import { tool } from './definition'

type Direction = 'toml-to-json' | 'json-to-toml'

const TOML_EXAMPLE = tool.exampleInput
const JSON_EXAMPLE = '{\n  "server": {\n    "host": "localhost",\n    "port": 8080\n  }\n}'

export default function Tool() {
  const [direction, setDirection] = useState<Direction>('toml-to-json')
  const [indent, setIndent] = useState('2')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const sourceFormat = direction === 'toml-to-json' ? 'TOML' : 'JSON'
  const resultFormat = direction === 'toml-to-json' ? 'JSON' : 'TOML'

  function updateInput(value: string) {
    setInput(value)
    setOutput('')
    setError('')
    setCopied(false)
  }

  function changeDirection(value: Direction) {
    if (value === direction) return
    // A previous result is already in the next mode's input format, so make
    // reversing the conversion a one-step workflow; otherwise avoid stale input.
    setInput(output || '')
    setOutput('')
    setError('')
    setCopied(false)
    setDirection(value)
  }

  async function convert() {
    setError('')
    setCopied(false)
    setBusy(true)
    try {
      const result = await runTool(tool.id, input, { direction, indent })
      setOutput(result)
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not convert this input.')
    } finally {
      setBusy(false)
    }
  }

  function loadExample() {
    updateInput(direction === 'toml-to-json' ? TOML_EXAMPLE : JSON_EXAMPLE)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      void convert()
    }
  }

  async function copyResult() {
    if (!output) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
      await navigator.clipboard.writeText(output)
      setCopied(true)
    } catch {
      setError('Clipboard access was denied. Select and copy the result manually.')
    }
  }

  function downloadResult() {
    if (!output) return
    const extension = direction === 'toml-to-json' ? 'json' : 'toml'
    const mime = direction === 'toml-to-json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'
    const url = URL.createObjectURL(new Blob([output], { type: mime }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.${extension}`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel flex flex-wrap items-end gap-3 p-4 sm:p-5" aria-label="Conversion settings">
        <div className="min-w-52 flex-1">
          <label htmlFor="toml-json-direction" className="mb-1.5 block text-sm font-semibold text-primary">Conversion direction</label>
          <select
            id="toml-json-direction"
            value={direction}
            onChange={event => changeDirection(event.target.value as Direction)}
            className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
          >
            <option value="toml-to-json">TOML → JSON</option>
            <option value="json-to-toml">JSON → TOML</option>
          </select>
        </div>
        {direction === 'toml-to-json' && (
          <div className="w-36">
            <label htmlFor="toml-json-indent" className="mb-1.5 block text-sm font-semibold text-primary">JSON indentation</label>
            <select
              id="toml-json-indent"
              value={indent}
              onChange={event => { setIndent(event.target.value); setOutput(''); setCopied(false) }}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            >
              <option value="0">Compact</option>
              <option value="2">2 spaces</option>
              <option value="4">4 spaces</option>
            </select>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadExample} className="btn btn-outline min-h-11 text-sm">Load example</button>
          <button type="button" onClick={clear} disabled={!input && !output} className="btn btn-outline min-h-11 text-sm disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="toml-json-input" className="text-sm font-semibold text-primary">{sourceFormat} input</label>
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="toml-json-input"
            value={input}
            onChange={event => updateInput(event.target.value)}
            onKeyDown={handleInputKeyDown}
            aria-describedby="toml-json-input-hint"
            aria-invalid={Boolean(error) || undefined}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={`Paste ${sourceFormat} data here…`}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <p id="toml-json-input-hint" className="mt-2 text-xs text-secondary">Press Ctrl/⌘ + Enter to convert.</p>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="toml-json-output" className="text-sm font-semibold text-primary">{resultFormat} output</label>
            <span className="text-xs text-secondary">{output ? `${output.length.toLocaleString()} characters` : 'Ready'}</span>
          </div>
          <textarea
            id="toml-json-output"
            value={output}
            readOnly
            spellCheck={false}
            placeholder={`${resultFormat} result will appear here…`}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copyResult()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}
            </button>
            <button type="button" onClick={downloadResult} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className="fa-solid fa-download" aria-hidden="true" />Download .{direction === 'toml-to-json' ? 'json' : 'toml'}
            </button>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-secondary">Conversion runs locally in your browser; input is not sent to a conversion service.</p>
        <button type="button" onClick={() => void convert()} disabled={busy || !input.trim()} className="btn btn-primary min-h-11 px-6 text-sm disabled:cursor-not-allowed disabled:opacity-60">
          <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-right-left'}`} aria-hidden="true" />{busy ? 'Converting…' : 'Convert'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    </div>
  )
}
