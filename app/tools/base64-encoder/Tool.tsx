'use client'

import { useState } from 'react'
import { decodeBase64Bytes, encodeBase64Bytes, run } from './logic'
import { tool } from './definition'

type Mode = 'encode-text' | 'encode-file' | 'decode'
const MAX_FILE_BYTES = 64 * 1024 * 1024

export default function Tool() {
  const [mode, setMode] = useState<Mode>('encode-text')
  const [textInput, setTextInput] = useState('')
  const [base64Input, setBase64Input] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [urlSafe, setUrlSafe] = useState(false)
  const [padding, setPadding] = useState(true)
  const [allowWhitespace, setAllowWhitespace] = useState(false)
  const [allowUnpadded, setAllowUnpadded] = useState(false)
  const [output, setOutput] = useState('')
  const [decodedBytes, setDecodedBytes] = useState<Uint8Array | null>(null)
  const [decodedText, setDecodedText] = useState<string | null>(null)
  const [downloadName, setDownloadName] = useState('decoded.bin')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const isEncoding = mode !== 'decode'

  function clearResult() {
    setOutput('')
    setDecodedBytes(null)
    setDecodedText(null)
    setError('')
    setCopied(false)
  }

  function selectMode(nextMode: Mode) {
    setMode(nextMode)
    clearResult()
  }

  async function process() {
    clearResult()
    setBusy(true)
    try {
      const options = {
        urlSafe: String(urlSafe),
        padding: String(padding),
        allowWhitespace: String(allowWhitespace),
        allowUnpadded: String(allowUnpadded),
      }
      if (mode === 'encode-text') {
        setOutput(run(textInput, { ...options, operation: 'encode' }))
      } else if (mode === 'encode-file') {
        if (!file) throw new Error('Choose a file to encode.')
        if (file.size > MAX_FILE_BYTES) throw new RangeError('File exceeds the 64 MiB Base64 processing limit.')
        setOutput(encodeBase64Bytes(new Uint8Array(await file.arrayBuffer()), options))
      } else {
        const bytes = decodeBase64Bytes(base64Input, options)
        setDecodedBytes(bytes)
        try {
          setDecodedText(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes))
        } catch {
          setDecodedText(null)
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not process this input.')
    } finally {
      setBusy(false)
    }
  }

  async function copyOutput() {
    const value = mode === 'decode' ? decodedText : output
    if (value === null || value === '') return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    let blob: Blob
    let filename: string
    if (mode === 'decode') {
      if (!decodedBytes) return
      const buffer = decodedBytes.slice().buffer
      blob = new Blob([buffer], { type: 'application/octet-stream' })
      filename = downloadName.trim() || 'decoded.bin'
    } else {
      if (!output) return
      blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
      filename = `${tool.id}.txt`
    }
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const hasResult = mode === 'decode' ? decodedBytes !== null : output.length > 0
  const canCopy = mode === 'decode' ? decodedText !== null && decodedText.length > 0 : output.length > 0

  return (
    <div>
      <div role="group" aria-label="Base64 operation" className="mb-4 flex flex-wrap gap-2">
        {([
          ['encode-text', 'Encode text'],
          ['encode-file', 'Encode file'],
          ['decode', 'Decode Base64'],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => selectMode(value)} aria-pressed={mode === value} className={`btn min-h-11 px-4 text-sm ${mode === value ? 'btn-primary' : 'btn-outline'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5">
          {mode === 'encode-text' && <>
            <label htmlFor="base64-text-input" className="mb-3 block text-sm font-semibold text-primary">Text to encode as UTF-8</label>
            <textarea id="base64-text-input" value={textInput} onChange={event => { setTextInput(event.target.value); clearResult() }} spellCheck={false} placeholder="Type or paste text to encode…" onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void process() } }} className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-secondary">
              <span>{textInput.length.toLocaleString()} characters · Ctrl/⌘ + Enter to run</span>
              <button type="button" onClick={() => { setTextInput(tool.exampleInput); clearResult() }} className="font-medium hover:text-primary">Load example</button>
            </div>
          </>}
          {mode === 'encode-file' && <>
            <label htmlFor="base64-file-input" className="mb-3 block text-sm font-semibold text-primary">Choose a local file</label>
            <input id="base64-file-input" type="file" onChange={event => { setFile(event.target.files?.[0] ?? null); clearResult() }} className="block min-h-12 w-full rounded-xl border border-border bg-input p-3 text-sm text-primary file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7]" />
            {file ? <p className="mt-3 break-all text-sm text-secondary">{file.name} · {file.size.toLocaleString()} bytes</p> : <p className="mt-3 text-sm text-secondary">Files are read locally in your browser; maximum size is 64 MiB.</p>}
          </>}
          {mode === 'decode' && <>
            <label htmlFor="base64-decode-input" className="mb-3 block text-sm font-semibold text-primary">Base64 to decode into original bytes</label>
            <textarea id="base64-decode-input" value={base64Input} onChange={event => { setBase64Input(event.target.value); clearResult() }} spellCheck={false} placeholder="Paste a Base64 or Base64URL value…" onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void process() } }} className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none" />
            <label htmlFor="base64-download-name" className="mt-3 block text-xs font-medium text-primary">Downloaded filename</label>
            <input id="base64-download-name" type="text" value={downloadName} onChange={event => setDownloadName(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:border-[#595be7] focus:outline-none" />
          </>}
        </section>

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-primary">{isEncoding ? 'Base64 output' : 'Decoded result'}</h2>
            <span className="text-xs text-secondary" aria-live="polite">
              {mode === 'decode' ? decodedBytes ? `${decodedBytes.length.toLocaleString()} bytes` : 'Ready' : output ? `${output.length.toLocaleString()} chars` : 'Ready'}
            </span>
          </div>
          {isEncoding ? <textarea aria-label="Base64 output" value={output} readOnly spellCheck={false} placeholder="Your Base64 result will appear here…" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" /> : decodedBytes === null ? <div className="flex min-h-64 items-center rounded-xl border border-border bg-input-readonly p-4 text-sm text-secondary">Decoded bytes will be available here. Binary content is never forced into a text field.</div> : <div className="min-h-64 rounded-xl border border-border bg-input-readonly p-4">
            <p className="text-sm font-medium text-primary">Decoded {decodedBytes.length.toLocaleString()} bytes</p>
            {decodedText !== null ? <>
              <label htmlFor="base64-decoded-text" className="mb-2 mt-4 block text-xs font-medium text-secondary">UTF-8 text preview</label>
              <textarea id="base64-decoded-text" value={decodedText} readOnly spellCheck={false} className="min-h-40 w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm leading-6 text-primary focus:outline-none" />
            </> : <p className="mt-3 text-sm text-secondary">This is binary data, not valid UTF-8 text. Download the original bytes below.</p>}
          </div>}
          {mode === 'decode' && decodedBytes !== null && <p className="mt-3 text-xs text-secondary">The byte sequence is preserved exactly; download it to save binary content.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyOutput} disabled={!canCopy} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy text'}</button>
            <button type="button" onClick={downloadOutput} disabled={!hasResult} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />{mode === 'decode' ? 'Download bytes' : 'Download Base64'}</button>
          </div>
        </section>
      </div>

      <section aria-label="Encoding options" className="tool-panel mt-4 p-4">
        <h2 className="mb-3 text-sm font-semibold text-primary">{isEncoding ? 'Encoding options' : 'Decoding options'}</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {isEncoding ? <>
            <label className="inline-flex min-h-8 items-center gap-2 text-sm text-primary"><input type="checkbox" checked={urlSafe} onChange={event => { setUrlSafe(event.target.checked); clearResult() }} className="h-4 w-4 accent-[#595be7]" />Use URL-safe alphabet (- and _)</label>
            <label className="inline-flex min-h-8 items-center gap-2 text-sm text-primary"><input type="checkbox" checked={!padding} onChange={event => { setPadding(!event.target.checked); clearResult() }} className="h-4 w-4 accent-[#595be7]" />Omit trailing padding (=)</label>
          </> : <>
            <label className="inline-flex min-h-8 items-center gap-2 text-sm text-primary"><input type="checkbox" checked={urlSafe} onChange={event => { setUrlSafe(event.target.checked); clearResult() }} className="h-4 w-4 accent-[#595be7]" />Accept URL-safe alphabet</label>
            <label className="inline-flex min-h-8 items-center gap-2 text-sm text-primary"><input type="checkbox" checked={allowWhitespace} onChange={event => { setAllowWhitespace(event.target.checked); clearResult() }} className="h-4 w-4 accent-[#595be7]" />Ignore ASCII whitespace</label>
            <label className="inline-flex min-h-8 items-center gap-2 text-sm text-primary"><input type="checkbox" checked={allowUnpadded} onChange={event => { setAllowUnpadded(event.target.checked); clearResult() }} className="h-4 w-4 accent-[#595be7]" />Allow missing padding</label>
          </>}
        </div>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-secondary">Runs locally in your browser. Input is limited to 64 MiB.</p>
        <button type="button" onClick={process} disabled={busy} className="btn btn-primary min-h-11 px-6 text-sm disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} aria-hidden="true" />{busy ? 'Processing…' : isEncoding ? 'Encode' : 'Decode'}</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
