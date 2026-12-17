'use client'

import { useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function decode() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(input))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not decode this Secret manifest.')
    }
  }

  function clear() {
    setInput('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/yaml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.yaml`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <aside role="note" aria-label="Secret handling warning" className="mb-4 rounded-xl border border-amber-400/50 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        <strong>Warning:</strong> decoded text appears in the output in clear text. Processing stays in your browser. Values that are not valid UTF-8 remain base64-encoded in <code>data</code>; do not share the output publicly.
      </aside>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5" aria-labelledby="secret-input-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="secret-input-heading" htmlFor="secret-manifest-input" className="text-sm font-semibold text-primary">Secret manifest (YAML)</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea
            id="secret-manifest-input"
            value={input}
            onChange={event => setInput(event.target.value)}
            spellCheck={false}
            aria-describedby="secret-input-help"
            placeholder="Paste one Kubernetes Secret YAML document…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                decode()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <div id="secret-input-help" className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-secondary">
            <span>{input.length.toLocaleString()} characters · Ctrl/⌘ + Enter to decode</span>
            <button type="button" onClick={clear} className="hover:text-primary">Clear</button>
          </div>
        </section>

        <section className="tool-panel p-4 sm:p-5" aria-labelledby="secret-output-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label id="secret-output-heading" htmlFor="secret-manifest-output" className="text-sm font-semibold text-primary">Decoded Secret (YAML)</label>
            <span className="text-xs text-secondary" aria-live="polite">{output ? `${output.length.toLocaleString()} characters` : 'Ready'}</span>
          </div>
          <textarea id="secret-manifest-output" value={output} readOnly spellCheck={false} placeholder="Decoded manifest will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40">{copied ? 'Copied' : 'Copy YAML'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40">Download YAML</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-secondary">Only values in <code>data</code> that decode as UTF-8 are moved to <code>stringData</code>.</p>
        <button type="button" onClick={decode} className="btn btn-primary min-h-11 px-6 text-sm">Decode Secret</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    </div>
  )
}
