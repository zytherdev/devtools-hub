'use client'

import { useState, type FormEvent } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { run } from './logic'
import { tool } from './definition'

type TemporalClaim = {
  value: number | null
  timestamp: string | null
  status: string
}

type DecodedJwt = {
  header: Record<string, unknown>
  payload: Record<string, unknown>
  claimAnalysis: {
    evaluatedAt: string
    temporal: Record<'exp' | 'nbf' | 'iat', TemporalClaim>
    note: string
  }
  signature: { present: boolean; encodedLength: number; decodedBytes: number; value: string }
  security: { signatureVerified: boolean; trusted: boolean; warning: string }
}

const inputClass = 'w-full rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'
const buttonClass = 'min-h-10 rounded-lg border border-border px-4 py-2 text-sm font-medium text-primary transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed disabled:opacity-50'
const primaryButtonClass = 'min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed disabled:opacity-50'

const temporalLabels = {
  exp: 'Expiration (exp)',
  nbf: 'Not valid before (nbf)',
  iat: 'Issued at (iat)',
} as const

function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

function statusLabel(status: string): string {
  return status.replaceAll('-', ' ')
}

function TemporalCard({ name, claim }: { name: keyof typeof temporalLabels; claim: TemporalClaim }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-input/50 p-3">
      <dt className="text-xs font-medium text-secondary">{temporalLabels[name]}</dt>
      <dd className="mt-1 break-words font-mono text-sm text-primary">{claim.timestamp ?? (claim.value === null ? '—' : `${claim.value} seconds (out of date range)`)}</dd>
      <dd className="mt-2 inline-flex rounded-full border border-border px-2 py-0.5 text-xs capitalize text-secondary">{statusLabel(claim.status)}</dd>
    </div>
  )
}

export default function Tool() {
  const [token, setToken] = useState('')
  const [result, setResult] = useState<DecodedJwt | null>(null)
  const [error, setError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')

  function decode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setCopyStatus('')
    try {
      setResult(JSON.parse(run(token, {})) as DecodedJwt)
    } catch (cause) {
      setResult(null)
      setError(cause instanceof Error ? cause.message : 'Unable to decode this JWT.')
    }
  }

  function loadExample() {
    setToken(tool.exampleInput)
    setResult(null)
    setError('')
    setCopyStatus('')
  }

  function clear() {
    setToken('')
    setResult(null)
    setError('')
    setCopyStatus('')
  }

  async function copyResult() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(toJson(result))
      setCopyStatus('Decoded JSON copied to clipboard.')
    } catch {
      setCopyStatus('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <form onSubmit={decode}>
          <label htmlFor="jwt-decoder-token" className="mb-2 block text-sm font-semibold text-primary">Compact JWT</label>
          <textarea
            id="jwt-decoder-token"
            name="token"
            value={token}
            onChange={event => {
              setToken(event.target.value)
              setResult(null)
              setError('')
              setCopyStatus('')
            }}
            maxLength={128 * 1024}
            rows={5}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby="jwt-decoder-help jwt-decoder-feedback"
            placeholder="Paste a three-part JWT: header.payload.signature"
            className={inputClass}
          />
          <p id="jwt-decoder-help" className="mt-2 text-xs leading-5 text-secondary">
            Decode locally in this browser. The signature is never displayed or verified, and decoded claims must not be trusted.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={!token.trim()} className={primaryButtonClass}>Decode token</button>
            <button type="button" onClick={loadExample} className={buttonClass}>Load example</button>
            <button type="button" onClick={clear} disabled={!token && !result && !error} className={buttonClass}>Clear</button>
          </div>
          <p
            id="jwt-decoder-feedback"
            role={error ? 'alert' : 'status'}
            aria-live={error ? 'assertive' : 'polite'}
            className={`mt-3 min-h-5 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}
          >
            {error || (result ? 'JWT decoded. This is a structural inspection, not a verification.' : 'Your token stays in this browser; no network lookup is performed.')}
          </p>
        </form>
      </ToolPanel>

      {result && (
        <ToolPanel className="p-4 sm:p-5">
          <section aria-labelledby="jwt-decoder-results-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="jwt-decoder-results-heading" className="font-semibold text-primary">Decoded token</h2>
              <button type="button" onClick={() => void copyResult()} className={buttonClass}>Copy structured JSON</button>
            </div>

            <div role="status" aria-live="polite" className="rounded-lg border border-amber-400/50 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
              {result.security.warning}
            </div>

            <section aria-labelledby="jwt-decoder-time-heading">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="jwt-decoder-time-heading" className="text-sm font-semibold text-primary">Registered time claims</h3>
                <p className="text-xs text-secondary">Snapshot at {result.claimAnalysis.evaluatedAt}</p>
              </div>
              <dl className="grid min-w-0 gap-2 sm:grid-cols-3">
                {(['exp', 'nbf', 'iat'] as const).map(name => <TemporalCard key={name} name={name} claim={result.claimAnalysis.temporal[name]} />)}
              </dl>
              <p className="mt-2 text-xs leading-5 text-secondary">{result.claimAnalysis.note}</p>
            </section>

            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <section aria-labelledby="jwt-decoder-header-heading" className="min-w-0">
                <h3 id="jwt-decoder-header-heading" className="mb-2 text-sm font-semibold text-primary">Header</h3>
                <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-input-readonly p-3 text-xs leading-5 text-primary" aria-label="Decoded JWT header">{toJson(result.header)}</pre>
              </section>
              <section aria-labelledby="jwt-decoder-payload-heading" className="min-w-0">
                <h3 id="jwt-decoder-payload-heading" className="mb-2 text-sm font-semibold text-primary">Payload / claims</h3>
                <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-input-readonly p-3 text-xs leading-5 text-primary" aria-label="Decoded JWT payload">{toJson(result.payload)}</pre>
              </section>
            </div>

            <section aria-labelledby="jwt-decoder-signature-heading" className="rounded-lg border border-border bg-input/50 p-3">
              <h3 id="jwt-decoder-signature-heading" className="text-sm font-semibold text-primary">Signature segment</h3>
              <p className="mt-1 text-sm text-secondary">
                {result.signature.present ? `${result.signature.encodedLength} encoded characters · ${result.signature.decodedBytes} decoded bytes · value hidden` : 'Empty signature segment'}
              </p>
              <p className="mt-1 text-xs text-secondary">Signature verified: no · Token trusted: no</p>
            </section>
            <p role="status" aria-live="polite" className="min-h-5 text-xs text-secondary">{copyStatus}</p>
          </section>
        </ToolPanel>
      )}
    </div>
  )
}
