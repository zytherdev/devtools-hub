'use client'

import { useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

const INDENT_OPTIONS = [1, 2, 3, 4, 6, 8]

export default function YamlFormatter() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [indent, setIndent] = useState('2')
  const [sortKeys, setSortKeys] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function format() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input, { indent, sortKeys: String(sortKeys) }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not format this YAML.')
    }
  }

  function loadExample() {
    setInput(tool.exampleInput)
    setOutput('')
    setError('')
    setCopied(false)
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  async function copy() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function download() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/yaml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'formatted.yaml'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-border bg-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-4 sm:gap-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="yaml-indent" className="text-sm font-medium text-primary">Indentation</label>
            <select id="yaml-indent" value={indent} onChange={event => setIndent(event.target.value)} className="min-h-10 rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none">
              {INDENT_OPTIONS.map(spaces => <option key={spaces} value={spaces}>{spaces} {spaces === 1 ? 'space' : 'spaces'}</option>)}
            </select>
          </div>
          <label htmlFor="yaml-sort-keys" className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-primary">
            <input id="yaml-sort-keys" type="checkbox" checked={sortKeys} onChange={event => setSortKeys(event.target.checked)} className="h-4 w-4 accent-[#595be7]" />
            Sort mapping keys recursively
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadExample} className="btn btn-outline min-h-10 text-sm">Load example</button>
          <button type="button" onClick={clear} className="btn btn-outline min-h-10 text-sm">Clear</button>
          <button type="button" onClick={format} className="btn btn-primary min-h-10 px-5 text-sm" aria-keyshortcuts="Control+Enter Meta+Enter"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Format YAML</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="yaml-input" className="text-sm font-semibold text-primary">YAML input</label>
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="yaml-input"
            value={input}
            onChange={event => setInput(event.target.value)}
            spellCheck={false}
            placeholder="Paste YAML to validate and format…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                format()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <p className="mt-2 text-xs text-secondary">Your YAML is parsed and formatted locally in this browser.</p>
        </section>

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="yaml-output" className="text-sm font-semibold text-primary">Formatted YAML</label>
            <span role="status" aria-live="polite" className="text-xs text-secondary">{output ? `${output.length.toLocaleString()} characters · Valid YAML` : 'Result appears here'}</span>
          </div>
          <textarea id="yaml-output" value={output} readOnly spellCheck={false} placeholder="Formatted YAML will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copy} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download .yaml</button>
          </div>
        </section>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="mt-4 text-xs text-secondary">Tip: use <kbd className="rounded border border-border px-1.5 py-0.5">Ctrl</kbd> + <kbd className="rounded border border-border px-1.5 py-0.5">Enter</kbd> to format from the input editor.</p>
    </div>
  )
}
