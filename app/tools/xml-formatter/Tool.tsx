'use client'

import { useState } from 'react'
import { tool } from './definition'
import { run } from './logic'

const INDENT_SIZES = ['1', '2', '3', '4', '6', '8']

export default function Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [indentSize, setIndentSize] = useState('2')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function format(source = input) {
    setError('')
    setCopied(false)
    try {
      setOutput(run(source, { indentSize }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not format this XML.')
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
    const url = URL.createObjectURL(new Blob([output], { type: 'application/xml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'formatted.xml'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-border bg-panel p-4">
        <div className="flex min-w-40 flex-col gap-1.5">
          <label htmlFor="xml-indent-size" className="text-sm font-medium text-primary">Indentation</label>
          <select
            id="xml-indent-size"
            value={indentSize}
            onChange={event => setIndentSize(event.target.value)}
            className="min-h-10 rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none"
          >
            {INDENT_SIZES.map(size => <option key={size} value={size}>{size} {size === '1' ? 'space' : 'spaces'}</option>)}
          </select>
        </div>
        <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError('') }} className="btn btn-outline min-h-10 text-sm">Load example</button>
        <button type="button" onClick={clear} className="min-h-10 px-2 text-sm text-secondary hover:text-primary">Clear</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="xml-input" className="text-sm font-semibold text-primary">XML input</label>
            <span className="text-xs text-secondary">{input.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="xml-input"
            value={input}
            onChange={event => setInput(event.target.value)}
            spellCheck={false}
            placeholder="Paste XML to format…"
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                format()
              }
            }}
            className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none"
          />
          <p className="mt-2 text-xs text-secondary">Ctrl/⌘ + Enter to format · Input is processed in your browser.</p>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="xml-output" className="text-sm font-semibold text-primary">Formatted XML</label>
            <span className="text-xs text-secondary">{output ? `${output.length.toLocaleString()} characters` : 'Ready'}</span>
          </div>
          <textarea id="xml-output" value={output} readOnly spellCheck={false} placeholder="Formatted XML will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">Download XML</button>
          </div>
        </section>
      </div>

      <div className="mt-4 flex justify-end">
        <button type="button" onClick={() => format()} className="btn btn-primary min-h-11 px-6 text-sm">Format XML</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    </div>
  )
}
