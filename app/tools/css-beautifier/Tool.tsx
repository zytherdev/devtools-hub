'use client'

import { useEffect, useRef, useState } from 'react'
import { defaultCSSOptions, formatCSSWithPreferences, MAX_CSS_INPUT_LENGTH, readCSSFile } from '@/app/tools/css-beautifier/logic'
import { tool } from '@/app/tools/css-beautifier/definition'

export default function CSSBeautifier() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [indentSize, setIndentSize] = useState(defaultCSSOptions.indentSize)
  const [indentChar, setIndentChar] = useState<' ' | '\t'>(defaultCSSOptions.indentChar)
  const [wrapLineLength, setWrapLineLength] = useState(defaultCSSOptions.printWidth)
  const [endWithNewline, setEndWithNewline] = useState(defaultCSSOptions.endWithNewline)
  const [message, setMessage] = useState('Ready')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  async function format() {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const result = await formatCSSWithPreferences(input, { indentSize, indentChar, wrapLineLength }, endWithNewline)
      setOutput(result)
      setMessage('CSS formatted successfully.')
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not format this CSS.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault()
        void format()
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  })

  async function loadFile(file?: File) {
    if (!file) return
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const contents = await readCSSFile(file)
      setInput(contents)
      setOutput('')
      setMessage(`Loaded ${file.name}.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read this CSS file.')
    } finally {
      setBusy(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setError('')
      setMessage('Copied formatted CSS to clipboard.')
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/css;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'formatted.css'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setMessage('Downloaded formatted.css.')
  }

  return <div>
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-input-readonly p-3 sm:p-4">
      <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError(''); setMessage('Example CSS loaded.') }} className="btn btn-outline text-sm">Load example</button>
      <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className="btn btn-outline text-sm disabled:opacity-60">Open .css or .txt</button>
      <input ref={fileInput} type="file" accept=".css,.txt,text/css,text/plain" aria-label="Choose a CSS or TXT file" className="sr-only" onChange={event => void loadFile(event.target.files?.[0])} />
      <p className="width-full md:width-auto text-xs leading-relaxed text-secondary">Files are read locally in your browser. Input is limited to {MAX_CSS_INPUT_LENGTH.toLocaleString()} JavaScript characters.</p>
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="tool-panel p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor="css-beautifier-input" className="text-sm font-semibold text-primary">CSS input</label>
          <span className="text-xs text-secondary">{input.length.toLocaleString()} characters</span>
        </div>
        <textarea id="css-beautifier-input" value={input} onChange={event => { setInput(event.target.value); setOutput(''); setError(''); setMessage('') }} spellCheck={false} placeholder="Paste CSS code…" className="min-h-80 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
      </section>
      <section className="tool-panel p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor="css-beautifier-output" className="text-sm font-semibold text-primary">Beautified CSS</label>
          <span className="text-xs text-secondary">{output.length.toLocaleString()} characters</span>
        </div>
        <textarea id="css-beautifier-output" value={output} readOnly spellCheck={false} placeholder="Formatted CSS appears here…" className="min-h-80 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copyOutput()} disabled={!output} className="btn btn-outline text-sm disabled:opacity-50">Copy</button>
          <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:opacity-50">Download .css</button>
        </div>
      </section>
    </div>

    <section className="tool-panel mt-4 flex flex-wrap items-end gap-4 p-4">
      <div>
        <label htmlFor="css-indent-size" className="mb-1 block text-xs font-medium text-secondary">Indent</label>
        <select id="css-indent-size" value={indentSize} onChange={event => { setIndentChar(' '); setIndentSize(Number(event.target.value)) }} className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary">
          <option value={2}>2 spaces</option><option value={4}>4 spaces</option>
        </select>
      </div>
      <div>
        <label htmlFor="css-line-width" className="mb-1 block text-xs font-medium text-secondary">Line width</label>
        <input id="css-line-width" type="number" min={40} max={160} value={wrapLineLength} onChange={event => setWrapLineLength(Number(event.target.value))} className="w-24 rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary" />
      </div>
      <button type="button" onClick={() => { setIndentChar(' '); setIndentSize(2) }} className="btn btn-outline text-sm">Spaces</button>
      <button type="button" onClick={() => { setIndentChar('\t'); setIndentSize(2) }} className="btn btn-outline text-sm">Use tabs</button>
      <label htmlFor="css-end-with-newline" className="flex items-center gap-2 text-sm font-medium text-primary">
        <input id="css-end-with-newline" aria-describedby="css-formatting-note" type="checkbox" checked={endWithNewline} onChange={event => setEndWithNewline(event.target.checked)} className="h-4 w-4 rounded border-border accent-accent" />
        End output with a newline
      </label>
      <button type="button" onClick={() => void format()} disabled={busy} className="btn btn-primary ml-auto min-h-10 px-5 text-sm disabled:opacity-60">{busy ? 'Formatting…' : 'Beautify CSS'}</button>
    </section>
    <p id="css-formatting-note" className="mt-2 text-xs leading-relaxed text-secondary">Formatting is performed locally. Use Ctrl+Enter (or Cmd+Enter on Mac) to beautify.</p>
    <p role="status" aria-live="polite" className={`mt-2 min-h-6 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>{error || message}</p>
  </div>
}
