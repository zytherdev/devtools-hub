'use client'

import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { tool } from './definition'
import { run } from './logic'

const fieldClass = 'min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus'
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-input px-4 py-2 text-sm font-medium text-primary transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7] disabled:cursor-not-allowed disabled:opacity-50'

export default function Tool() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [xml, setXml] = useState('')
  const [json, setJson] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const updateXml = (value: string) => {
    setXml(value)
    setJson('')
    setError('')
    setStatus('')
  }

  const convert = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setStatus('')
    try {
      setJson(run(xml, {}))
      setStatus('XML converted to JSON.')
    } catch (cause) {
      setJson('')
      setError(cause instanceof Error ? cause.message : 'Unable to convert this XML document.')
    }
  }

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    input.value = ''
    try {
      updateXml(await file.text())
      setStatus(`Loaded ${file.name}. Convert it to see the JSON result.`)
    } catch {
      setError('Could not read that file. Choose a readable XML or text file.')
    }
  }

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(json)
      setStatus('JSON copied to clipboard.')
    } catch {
      setError('Clipboard access is unavailable. Select the JSON result and copy it manually.')
    }
  }

  const downloadJson = () => {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'converted.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <section className="space-y-5" aria-labelledby="xml-json-heading">
      <header>
        <h2 id="xml-json-heading" className="text-lg font-semibold text-primary">Convert XML to JSON</h2>
        <p className="mt-1 text-sm leading-6 text-secondary">Paste XML or load a local file. Conversion runs in your browser; no data is uploaded.</p>
      </header>

      <form onSubmit={convert}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="xml-to-json-input" className="text-sm font-semibold text-primary">XML input</label>
              <div className="flex flex-wrap gap-2">
                <input ref={fileInputRef} id="xml-to-json-file" type="file" accept=".xml,.txt,application/xml,text/xml,text/plain" onChange={loadFile} aria-hidden="true" tabIndex={-1} className="sr-only" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className={actionClass}>Load XML file</button>
                <button type="button" onClick={() => updateXml(tool.exampleInput ?? '')} className={actionClass}>Load example</button>
                <button type="button" onClick={() => updateXml('')} disabled={!xml} className={actionClass}>Clear</button>
              </div>
            </div>
            <textarea
              id="xml-to-json-input"
              value={xml}
              onChange={event => updateXml(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-describedby="xml-to-json-help"
              placeholder="Paste an XML document here…"
              className={fieldClass}
            />
            <p id="xml-to-json-help" className="mt-2 text-xs leading-5 text-secondary">Repeated sibling elements become arrays. Attributes use <code>@name</code>; mixed text uses <code>#text</code>. Press Ctrl/⌘ + Enter to convert.</p>
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="xml-to-json-output" className="text-sm font-semibold text-primary">JSON output</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => void copyJson()} disabled={!json} className={actionClass}>Copy JSON</button>
                <button type="button" onClick={downloadJson} disabled={!json} className={actionClass}>Download .json</button>
              </div>
            </div>
            <textarea id="xml-to-json-output" value={json} readOnly spellCheck={false} aria-label="Converted JSON output" placeholder="Your formatted JSON will appear here…" className={`${fieldClass} bg-input-readonly`} />
            <p className="mt-2 text-xs text-secondary" aria-live="polite">{json ? `${json.length.toLocaleString()} characters` : 'No output yet'}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary min-h-11 px-6 text-sm">Convert to JSON</button>
          <span role="status" aria-live="polite" className="text-sm text-secondary">{status}</span>
        </div>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    </section>
  )
}
