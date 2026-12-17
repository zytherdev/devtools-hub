'use client'

import { useRef, useState } from 'react'
import { inspectBytes } from './logic'

type Inspection = ReturnType<typeof inspectBytes>
const HEADER_BYTES = 8192

export default function Tool() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<Inspection | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function clear() {
    setFile(null)
    setResult(null)
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  async function inspect() {
    if (!file) {
      setError('Choose a file to inspect.')
      return
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const header = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer())
      setResult(inspectBytes(file.name, file.type, header, file.size))
    } catch {
      setError('This file could not be read in the browser. Choose it again and retry.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4" aria-busy={busy}>
      <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="mime-file-heading">
        <h2 id="mime-file-heading" className="text-sm font-semibold text-primary">Inspect a local file</h2>
        <p id="mime-file-help" className="mt-2 text-sm leading-6 text-secondary">
          Choose a file to compare its filename extension and browser-reported type with recognizable header signatures. Only the first {HEADER_BYTES.toLocaleString()} bytes are read, in this browser.
        </p>
        <label htmlFor="mime-file-input" className="mt-4 block text-sm font-medium text-primary">File to inspect</label>
        <input
          ref={fileRef}
          id="mime-file-input"
          type="file"
          aria-describedby="mime-file-help"
          disabled={busy}
          onChange={event => {
            setFile(event.target.files?.[0] ?? null)
            setResult(null)
            setError('')
          }}
          className="mt-2 block min-h-12 w-full max-w-full rounded-lg border border-border bg-input p-2 text-sm text-primary file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-panel file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
        />
        {file && <p className="mt-3 break-all text-sm text-secondary">Selected: {file.name} · {file.size.toLocaleString()} bytes</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => void inspect()} disabled={!file || busy} className="btn btn-primary min-h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-50">
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'}`} aria-hidden="true" />
            {busy ? 'Inspecting…' : 'Inspect file'}
          </button>
          <button type="button" onClick={clear} disabled={busy && !file} className="btn btn-outline min-h-11 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50">Clear</button>
        </div>
        <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-secondary">
          {busy ? 'Reading the file header locally…' : result ? 'Inspection complete.' : ''}
        </p>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      {result && <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="mime-result-heading">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="mime-result-heading" className="text-sm font-semibold text-primary">Inspection results</h2>
          <span className="break-all text-xs text-secondary">{result.fileName}</span>
        </div>
        <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border p-3">
            <dt className="text-xs font-medium text-secondary">Recognized header signature</dt>
            <dd className="mt-1 break-all font-mono text-sm text-primary">{result.signatureMimeType ?? 'Not recognized'}</dd>
            {result.signatureConfidence && <dd className="mt-1 text-xs text-secondary">{result.signatureConfidence === 'container' ? 'Container signature only' : 'Format signature'}</dd>}
          </div>
          <div className="min-w-0 rounded-lg border border-border p-3">
            <dt className="text-xs font-medium text-secondary">MIME type(s) associated with extension</dt>
            <dd className="mt-1 break-all font-mono text-sm text-primary">{result.extension ? `.${result.extension}` : 'No recognizable extension'}</dd>
            <dd className="mt-1 break-words text-sm text-primary">{result.extensionMimeTypes.length ? result.extensionMimeTypes.join(', ') : 'No local reference match'}</dd>
          </div>
          <div className="min-w-0 rounded-lg border border-border p-3">
            <dt className="text-xs font-medium text-secondary">Browser-reported file type</dt>
            <dd className="mt-1 break-all font-mono text-sm text-primary">{result.browserMimeType ?? 'Not provided by browser'}</dd>
          </div>
          <div className="min-w-0 rounded-lg border border-border p-3">
            <dt className="text-xs font-medium text-secondary">File size</dt>
            <dd className="mt-1 text-sm text-primary">{result.size.toLocaleString()} bytes</dd>
          </div>
        </dl>
        {result.signatureMimeType && <div className="mt-4 space-y-1 text-sm">
          {result.extensionMatchesSignature === false && <p className="font-medium text-amber-700 dark:text-amber-300">The recognized signature does not match the MIME type(s) listed for this filename extension.</p>}
          {result.browserTypeMatchesSignature === false && <p className="font-medium text-amber-700 dark:text-amber-300">The browser-reported type differs from the recognized signature.</p>}
          {result.extensionMatchesSignature === true && <p className="text-secondary">The signature is compatible with at least one MIME type listed for this extension.</p>}
          {result.browserTypeMatchesSignature === true && <p className="text-secondary">The browser-reported type is compatible with the recognized signature.</p>}
        </div>}
        <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-secondary">{result.message} This is a local header check, not a complete format parser or malware/security scan; file extensions and browser-reported types are hints, not proof.</p>
      </section>}
    </div>
  )
}
