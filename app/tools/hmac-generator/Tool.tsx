'use client'

import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { runTool } from '@/app/lib/tools/toolEngine'
import { ToolPanel } from '@/app/components/ToolPanel'
import { HMAC_ALGORITHMS, HMAC_ENCODINGS, MAX_INPUT_BYTES, MAX_SECRET_KEY_BYTES, MAX_SIGNATURE_CHARS, truncateUtf8, utf8ByteLength, verify } from './logic'
import type { HmacAlgorithm, HmacEncoding } from './logic'
import { tool } from './definition'

type HmacMode = 'generate' | 'verify'

export default function Tool() {
  const [input, setInput] = useState(tool.exampleInput)
  const [secretKey, setSecretKey] = useState('')
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('SHA-256')
  const [encoding, setEncoding] = useState<HmacEncoding>('hex')
  const [mode, setMode] = useState<HmacMode>('generate')
  const [verificationSignature, setVerificationSignature] = useState('')
  const [verificationResult, setVerificationResult] = useState<boolean | null>(null)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showSecretKey, setShowSecretKey] = useState(false)
  const [copied, setCopied] = useState(false)
  const [limitNotice, setLimitNotice] = useState('')
  const operationId = useRef(0)

  const inputBytes = utf8ByteLength(input)
  const keyBytes = utf8ByteLength(secretKey)

  function invalidateCurrentResult() {
    operationId.current += 1
    setBusy(false)
    setOutput('')
    setVerificationResult(null)
    setError('')
    setCopied(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const currentOperation = ++operationId.current
    setError('')
    setOutput('')
    setVerificationResult(null)
    setCopied(false)
    setBusy(true)
    try {
      if (mode === 'verify') {
        const matches = await verify(input, verificationSignature, { secretKey, algorithm, encoding })
        if (operationId.current === currentOperation) setVerificationResult(matches)
      } else {
        const result = await runTool(tool.id, input, { secretKey, algorithm, encoding })
        if (operationId.current === currentOperation) setOutput(result)
      }
    } catch (cause) {
      if (operationId.current === currentOperation) {
        setError(cause instanceof Error ? cause.message : 'Could not process the HMAC.')
      }
    } finally {
      if (operationId.current === currentOperation) setBusy(false)
    }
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
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${tool.id}.txt`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function clear() {
    operationId.current += 1
    setBusy(false)
    setInput('')
    setSecretKey('')
    setVerificationSignature('')
    setVerificationResult(null)
    setOutput('')
    setError('')
    setCopied(false)
    setShowSecretKey(false)
    setLimitNotice('')
    setMode('generate')
  }

  return (
    <div className="space-y-4">
      <form onSubmit={event => void handleSubmit(event)}>
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-semibold text-primary">HMAC action</legend>
          <div className="flex flex-wrap gap-4">
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-primary">
              <input type="radio" name="hmac-mode" value="generate" checked={mode === 'generate'} onChange={() => { invalidateCurrentResult(); setMode('generate') }} className="accent-current" />
              Generate signature
            </label>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-primary">
              <input type="radio" name="hmac-mode" value="verify" checked={mode === 'verify'} onChange={() => { invalidateCurrentResult(); setMode('verify') }} className="accent-current" />
              Verify signature
            </label>
          </div>
        </fieldset>

        <div className="grid gap-4 lg:grid-cols-2">
          <ToolPanel>
            <label htmlFor="hmac-input" className="mb-3 block text-sm font-semibold text-primary">Message</label>
            <textarea
              id="hmac-input"
              value={input}
              maxLength={MAX_INPUT_BYTES}
              onChange={event => {
                invalidateCurrentResult()
                const next = truncateUtf8(event.currentTarget.value, MAX_INPUT_BYTES)
                setInput(next)
                setLimitNotice(next.length < event.currentTarget.value.length ? 'Message truncated at the 1 MiB UTF-8 limit.' : '')
              }}
              spellCheck={false}
              className="min-h-48 w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
              aria-describedby="hmac-input-hint"
            />
            <p id="hmac-input-hint" className="mt-2 text-xs text-secondary">
              UTF-8 input limit: 1 MiB ({inputBytes.toLocaleString()} bytes used). Empty messages are allowed.
            </p>
            {limitNotice.startsWith('Message') && <p role="status" className="mt-1 text-xs text-amber-700 dark:text-amber-300">{limitNotice}</p>}
          </ToolPanel>

          <ToolPanel>
            <label htmlFor="hmac-secret" className="mb-3 block text-sm font-semibold text-primary">Secret key</label>
            <div className="flex gap-2">
              <input
                id="hmac-secret"
                type={showSecretKey ? 'text' : 'password'}
                value={secretKey}
                maxLength={MAX_SECRET_KEY_BYTES}
                onChange={event => {
                  invalidateCurrentResult()
                  const next = truncateUtf8(event.currentTarget.value, MAX_SECRET_KEY_BYTES)
                  setSecretKey(next)
                  setLimitNotice(next.length < event.currentTarget.value.length ? 'Secret key truncated at the 64 KiB UTF-8 limit.' : '')
                }}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                aria-describedby="hmac-secret-hint"
              />
              <button
                type="button"
                onClick={() => setShowSecretKey(value => !value)}
                aria-label={showSecretKey ? 'Hide secret key' : 'Show secret key'}
                className="rounded-lg border border-border px-3 text-sm text-secondary transition hover:bg-hover"
              >
                {showSecretKey ? 'Hide' : 'Show'}
              </button>
            </div>
            <p id="hmac-secret-hint" className="mt-2 text-xs text-secondary">
              Required. UTF-8 key limit: 64 KiB ({keyBytes.toLocaleString()} bytes used). The key is masked by default.
            </p>
            {limitNotice.startsWith('Secret') && <p role="status" className="mt-1 text-xs text-amber-700 dark:text-amber-300">{limitNotice}</p>}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="hmac-algorithm" className="mb-2 block text-sm font-medium text-primary">Algorithm</label>
                <select
                  id="hmac-algorithm"
                  value={algorithm}
                  onChange={event => { invalidateCurrentResult(); setLimitNotice(''); setAlgorithm(event.currentTarget.value as HmacAlgorithm) }}
                  className="w-full rounded-lg border border-border bg-input p-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                >
                  {HMAC_ALGORITHMS.map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="hmac-encoding" className="mb-2 block text-sm font-medium text-primary">Signature encoding</label>
                <select
                  id="hmac-encoding"
                  value={encoding}
                  onChange={event => { invalidateCurrentResult(); setLimitNotice(''); setEncoding(event.currentTarget.value as HmacEncoding) }}
                  className="w-full rounded-lg border border-border bg-input p-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                >
                  {HMAC_ENCODINGS.map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>
            </div>
          </ToolPanel>
        </div>

        {mode === 'verify' && (
          <ToolPanel>
            <label htmlFor="hmac-signature" className="mb-2 block text-sm font-semibold text-primary">Signature to verify</label>
            <input
              id="hmac-signature"
              type="text"
              value={verificationSignature}
              maxLength={MAX_SIGNATURE_CHARS}
              onChange={event => { invalidateCurrentResult(); setVerificationSignature(event.currentTarget.value) }}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={`Paste ${encoding} signature`}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
              aria-describedby="hmac-signature-hint"
            />
            <p id="hmac-signature-hint" className="mt-2 text-xs text-secondary">Paste the complete signature in the selected {encoding} encoding. Invalid formats are reported as non-matching.</p>
          </ToolPanel>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className="btn btn-primary min-h-10 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50">
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : mode === 'verify' ? 'fa-shield-halved' : 'fa-key'}`} aria-hidden="true" />
            {busy ? 'Processing…' : mode === 'verify' ? 'Verify HMAC' : 'Generate HMAC'}
          </button>
          <button type="button" onClick={clear} className="btn btn-outline text-sm">Clear</button>
        </div>
      </form>

      {error && <p role="alert" className="rounded-lg border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      {mode === 'verify' ? (
        <ToolPanel>
          <h2 className="mb-3 text-sm font-semibold text-primary">Verification result</h2>
          <p role="status" aria-live="polite" aria-atomic="true" className={`rounded-lg border px-4 py-3 text-sm ${verificationResult === true ? 'border-green-300/50 bg-green-50 text-green-800 dark:bg-green-950/30 dark:text-green-300' : verificationResult === false ? 'border-red-300/50 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300' : 'border-border bg-input-readonly text-secondary'}`}>
            {busy ? 'Verifying signature…' : verificationResult === true ? 'Signature is valid for this message and key.' : verificationResult === false ? 'Signature does not match this message and key.' : 'Paste a signature and choose Verify HMAC.'}
          </p>
        </ToolPanel>
      ) : (
        <ToolPanel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="hmac-output" className="text-sm font-semibold text-primary">Generated HMAC</label>
            <span role="status" aria-live="polite" aria-atomic="true" className="text-xs text-secondary">
              {busy ? 'Generating…' : output ? `${output.length.toLocaleString()} characters generated` : 'Ready'}
            </span>
          </div>
          <textarea
            id="hmac-output"
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Your HMAC will appear here…"
            className="min-h-28 w-full resize-y rounded-lg border border-border bg-input-readonly p-3 font-mono text-sm text-primary placeholder:text-secondary focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copyOutput()} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <i className="fa-solid fa-download" aria-hidden="true" />Download
            </button>
          </div>
        </ToolPanel>
      )}

      <p className="text-xs leading-5 text-secondary">
        HMAC is a message authentication code, not encryption or a password hash. The message and key are processed locally with browser Web Crypto and are not sent anywhere. Clear the key when finished.
      </p>
    </div>
  )
}
