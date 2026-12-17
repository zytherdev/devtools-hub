'use client'
import { useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { decodeCertificate, MAX_CERTIFICATE_BYTES, MAX_PEM_TEXT_BYTES } from './logic'
import { tool } from './definition'

export default function Tool() {
  const [pem, setPem] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')
  const decoded = result ? JSON.parse(result) as {
    basicConstraints: { ca: boolean; pathLengthConstraint?: number } | null
    keyUsage: string[] | null
    extendedKeyUsage: { oid: string; name: string }[] | null
    subjectAlternativeNames: { type: string; value: string }[]
  } : null

  function clear() {
    setPem('')
    setResult('')
    setError('')
    setFileName('')
  }

  async function loadFile(file?: File) {
    if (!file) return
    setError('')
    setResult('')
    setFileName('')
    setBusy(true)
    try {
      if (file.size > MAX_PEM_TEXT_BYTES) throw new RangeError('Selected file exceeds the 256 KiB file-reading limit; PEM text is limited to 256 KiB and DER certificates to 128 KiB.')
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (new TextDecoder().decode(bytes.subarray(0, 32)).includes('-----BEGIN CERTIFICATE-----')) {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
        setPem(text)
        setFileName(file.name)
      } else {
        if (bytes.byteLength > MAX_CERTIFICATE_BYTES) throw new RangeError('Selected DER certificate exceeds the 128 KiB processing limit.')
        setPem('')
        setResult(decodeCertificate(bytes))
        setFileName(file.name)
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read this certificate file.')
    } finally { setBusy(false) }
  }

  function decodePem() {
    setError('')
    setResult('')
    setBusy(true)
    try { setResult(decodeCertificate(pem)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not decode this certificate.') }
    finally { setBusy(false) }
  }

  return (
    <div className="space-y-6" aria-label={tool.name} aria-busy={busy}>
      <ToolPanel>
        <label htmlFor="certificate-decoder-pem" className="mb-3 block font-medium text-primary">PEM X.509 certificate</label>
        <textarea
          id="certificate-decoder-pem"
          value={pem}
          onChange={event => { setPem(event.target.value); setResult(''); setError(''); setFileName('') }}
          disabled={busy}
          placeholder="Paste one -----BEGIN CERTIFICATE----- PEM block"
          spellCheck={false}
          autoComplete="off"
          maxLength={MAX_PEM_TEXT_BYTES}
          className="min-h-56 w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
          aria-describedby="certificate-decoder-hint"
        />
        <p id="certificate-decoder-hint" className="mt-2 text-xs text-secondary">
          PEM text limit: 256 KiB. For binary DER, choose a certificate file (maximum 128 KiB). The input starts empty and is never saved by this tool.
        </p>
      </ToolPanel>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={decodePem} disabled={busy || !pem.trim()} className="flex items-center gap-2 rounded-lg bg-action px-4 py-2 text-action transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
          <i className={`fas ${busy ? 'fa-spinner fa-spin' : 'fa-certificate'}`} aria-hidden="true" />
          {busy ? 'Decoding…' : 'Decode certificate'}
        </button>
        <label className={`flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-primary transition focus-within:outline-none focus-within:ring-2 focus-within:ring-border-focus ${busy ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-hover'}`}>
          <i className="fas fa-file-arrow-up" aria-hidden="true" />
          Choose PEM or DER file
          <input type="file" accept=".pem,.crt,.cer,.der,application/x-pem-file,application/pkix-cert,application/x-x509-ca-cert" className="sr-only" disabled={busy} onChange={event => { void loadFile(event.target.files?.[0]); event.currentTarget.value = '' }} />
        </label>
        <button type="button" onClick={clear} disabled={busy} className="rounded-lg border border-border px-4 py-2 text-primary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50">Clear</button>
        {fileName && <span className="text-sm text-secondary">Loaded locally: {fileName}</span>}
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-secondary">{busy ? 'Reading and decoding certificate locally…' : ''}</p>

      <ToolPanel>
        <p className="font-medium text-primary">Privacy and scope</p>
        <p className="mt-2 text-sm text-secondary">Decoding runs in this browser. Certificate contents are not intentionally transmitted, logged, or persisted by this tool; clearing the page removes its in-memory result. Normal website hosting and asset requests still occur.</p>
        <p className="mt-2 text-sm font-medium text-secondary">Decoding is not trust-chain validation. This tool does not verify signatures, certificate chains, revocation, hostname matching, or whether a certificate should be trusted.</p>
      </ToolPanel>

      {error && <ToolPanel><p role="alert" className="font-medium text-red-600 dark:text-red-300">{error}</p></ToolPanel>}
      {result && decoded && <>
        <ToolPanel>
          <h2 className="mb-4 font-semibold text-primary">Certificate extensions{fileName ? ` — ${fileName}` : ''}</h2>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border p-3">
              <dt className="text-sm font-medium text-secondary">Basic constraints</dt>
              <dd className="mt-1 break-words text-primary">{decoded.basicConstraints ? <>
                {decoded.basicConstraints.ca ? 'CA certificate' : 'End-entity certificate'}
                {decoded.basicConstraints.pathLengthConstraint !== undefined && ` · maximum CA path length ${decoded.basicConstraints.pathLengthConstraint}`}
              </> : 'Not present'}</dd>
            </div>
            <div className="min-w-0 rounded-lg border border-border p-3">
              <dt className="text-sm font-medium text-secondary">Key usage</dt>
              <dd className="mt-1 break-words text-primary">{decoded.keyUsage?.length ? decoded.keyUsage.join(', ') : 'Not present'}</dd>
            </div>
            <div className="min-w-0 rounded-lg border border-border p-3">
              <dt className="text-sm font-medium text-secondary">Extended key usage</dt>
              <dd className="mt-1 break-words text-primary">{decoded.extendedKeyUsage?.length
                ? decoded.extendedKeyUsage.map(usage => `${usage.name} (${usage.oid})`).join(', ')
                : 'Not present'}</dd>
            </div>
            <div className="min-w-0 rounded-lg border border-border p-3">
              <dt className="text-sm font-medium text-secondary">Subject alternative names</dt>
              <dd className="mt-1 break-words text-primary">{decoded.subjectAlternativeNames.length
                ? decoded.subjectAlternativeNames.map(name => `${name.type}: ${name.value}`).join(', ')
                : 'Not present'}</dd>
            </div>
          </dl>
          <details className="mt-4">
            <summary className="cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-border-focus">Show complete decoded metadata (JSON)</summary>
            <pre className="mt-3 max-h-[36rem] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-input p-4 font-mono text-sm text-primary">{result}</pre>
          </details>
        </ToolPanel>
      </>}
    </div>
  )
}
