'use client'

import { useState } from 'react'
import { tool } from './definition'
import { generateJwt } from './logic'

const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus'
const areaClass = 'w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none'
const signingSecretHelp = 'Secret is used locally in this browser and is never sent to a signing service. Use a unique, random secret of at least 32 UTF-8 bytes.'

export default function Tool() {
  const [payload, setPayload] = useState('')
  const [secret, setSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [expiresIn, setExpiresIn] = useState('')
  const [includeIssuedAt, setIncludeIssuedAt] = useState(false)
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  function clearResult() {
    setToken('')
    setError('')
    setCopied(false)
  }

  async function createToken() {
    setBusy(true)
    clearResult()
    try {
      const options: Record<string, string> = { secret, includeIssuedAt: String(includeIssuedAt) }
      if (expiresIn) options.expiresIn = expiresIn
      setToken(await generateJwt(payload, options))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not generate this JWT.')
    } finally {
      setBusy(false)
    }
  }

  async function copyToken() {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadToken() {
    if (!token) return
    const url = URL.createObjectURL(new Blob([token], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'jwt-token.txt'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function reset() {
    setPayload('')
    setSecret('')
    setShowSecret(false)
    setExpiresIn('')
    setIncludeIssuedAt(false)
    clearResult()
  }

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="jwt-payload-heading" className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="jwt-payload-heading" className="text-sm font-semibold text-primary">JWT payload</h2>
            <button type="button" onClick={() => { setPayload(tool.exampleInput); clearResult() }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <label htmlFor="jwt-payload" className="text-sm text-secondary">Claims as a JSON object</label>
          <textarea
            id="jwt-payload"
            value={payload}
            onChange={event => { setPayload(event.target.value); clearResult() }}
            spellCheck={false}
            aria-describedby="jwt-payload-help"
            placeholder={'{\n  "sub": "user-123",\n  "role": "developer"\n}'}
            onKeyDown={event => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                void createToken()
              }
            }}
            className={`${areaClass} mt-1.5 min-h-64`}
          />
          <p id="jwt-payload-help" className="mt-2 text-xs leading-5 text-secondary">JWT payloads are readable, not encrypted. Do not include passwords or other secrets.</p>
        </section>

        <section aria-labelledby="jwt-signing-heading" className="tool-panel p-4 sm:p-5">
          <h2 id="jwt-signing-heading" className="mb-4 text-sm font-semibold text-primary">Signing configuration</h2>
          <label htmlFor="jwt-secret" className="text-sm font-medium text-primary">HS256 secret</label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="jwt-secret"
              type={showSecret ? 'text' : 'password'}
              value={secret}
              onChange={event => { setSecret(event.target.value); clearResult() }}
              autoComplete="new-password"
              aria-describedby="jwt-secret-help"
              className={`${fieldClass} mt-0 min-w-0 flex-1 font-mono`}
              placeholder="At least 32 UTF-8 bytes"
            />
            <button type="button" onClick={() => setShowSecret(value => !value)} aria-label={showSecret ? 'Hide signing secret' : 'Show signing secret'} aria-pressed={showSecret} className="min-h-11 rounded-lg border border-border px-3 text-sm text-primary transition hover:bg-hover focus:outline-none focus:ring-2 focus:ring-border-focus">{showSecret ? 'Hide' : 'Show'}</button>
          </div>
          <p id="jwt-secret-help" className="mt-2 text-xs leading-5 text-secondary">{signingSecretHelp}</p>

          <div className="mt-5">
            <label htmlFor="jwt-expiration" className="text-sm font-medium text-primary">Expiration</label>
            <select id="jwt-expiration" value={expiresIn} onChange={event => { setExpiresIn(event.target.value); clearResult() }} className={fieldClass}>
              <option value="">No expiration claim</option>
              <option value="900">15 minutes</option>
              <option value="3600">1 hour</option>
              <option value="86400">24 hours</option>
              <option value="604800">7 days</option>
            </select>
            <p className="mt-1.5 text-xs leading-5 text-secondary">Adds an <code>exp</code> NumericDate claim. Existing <code>exp</code> values are not overwritten.</p>
          </div>

          <label htmlFor="jwt-issued-at" className="mt-5 flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border p-3 text-sm text-primary">
            <input id="jwt-issued-at" type="checkbox" checked={includeIssuedAt} onChange={event => { setIncludeIssuedAt(event.target.checked); clearResult() }} className="mt-0.5 h-4 w-4 accent-[#595be7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7]" />
            <span><span className="font-medium">Include issued-at claim (<code>iat</code>)</span><span className="mt-1 block text-xs leading-5 text-secondary">Adds the current Unix time in seconds when the token is generated.</span></span>
          </label>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => void createToken()} disabled={busy} className="btn btn-primary min-h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-key'}`} aria-hidden="true" />{busy ? 'Signing…' : 'Generate JWT'}</button>
            <button type="button" onClick={reset} className="min-h-11 rounded-lg border border-border px-4 py-2 text-sm text-primary transition hover:bg-hover focus:outline-none focus:ring-2 focus:ring-border-focus">Clear</button>
          </div>
          <p className="mt-3 text-xs text-secondary">Signs locally with HS256 · Ctrl/⌘ + Enter from the payload field</p>
        </section>
      </div>

      <section aria-labelledby="jwt-output-heading" className="tool-panel mt-4 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="jwt-output-heading" className="text-sm font-semibold text-primary">Generated token</h2>
          <span className="text-xs text-secondary" aria-live="polite">{token ? `${token.length.toLocaleString()} characters · HS256` : 'Token output'}</span>
        </div>
        <textarea id="jwt-token-output" value={token} readOnly spellCheck={false} aria-label="Generated compact JWT" placeholder="Your signed JWT will appear here…" className={`${areaClass} min-h-28 break-all bg-input-readonly`} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copyToken()} disabled={!token} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy token'}</button>
          <button type="button" onClick={downloadToken} disabled={!token} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download token</button>
        </div>
      </section>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
