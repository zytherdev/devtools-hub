'use client'

import { useState, type FormEvent } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { MAX_USER_AGENT_LENGTH, normalizeUserAgentClientHints, parseUserAgent, type ParsedUserAgent, type UserAgentClientHints } from './logic'
import { tool } from './definition'

const exampleInput = tool.exampleInput
const focusClass = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'
const highEntropyHintNames = ['architecture', 'bitness', 'model', 'platformVersion', 'fullVersionList']

type NavigatorWithUserAgentData = Navigator & {
  userAgentData?: {
    brands: Array<{ brand: string; version: string }>
    mobile: boolean
    platform: string
    getHighEntropyValues?: (hints: string[]) => Promise<unknown>
  }
}

function getUserAgentData() {
  return (navigator as NavigatorWithUserAgentData).userAgentData
}

export default function UserAgentParser() {
  const [userAgent, setUserAgent] = useState(exampleInput)
  const [result, setResult] = useState<ParsedUserAgent | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [clientHints, setClientHints] = useState<UserAgentClientHints | null>(null)
  const [hintStatus, setHintStatus] = useState<string | null>(null)
  const [requestingHints, setRequestingHints] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      setResult(parseUserAgent(userAgent))
      setError(null)
      setClientHints(null)
      setHintStatus(null)
    } catch (caught) {
      setResult(null)
      setError(caught instanceof Error ? caught.message : 'Unable to parse this user-agent string.')
    }
  }

  const handleExample = () => {
    setUserAgent(exampleInput)
    try {
      setResult(parseUserAgent(exampleInput))
      setError(null)
      setClientHints(null)
      setHintStatus(null)
    } catch {
      setResult(null)
      setError('The built-in example could not be parsed.')
    }
  }

  const handleCurrentBrowser = () => {
    const currentUserAgent = navigator.userAgent
    setUserAgent(currentUserAgent)
    try {
      setResult(parseUserAgent(currentUserAgent))
      setError(null)
      const userAgentData = getUserAgentData()
      if (userAgentData) {
        setClientHints(normalizeUserAgentClientHints(userAgentData))
        setHintStatus('Showing the low-entropy Client Hints exposed by this browser.')
      } else {
        setClientHints(null)
        setHintStatus('This browser does not expose the User-Agent Client Hints API. The User-Agent string is still shown above.')
      }
    } catch (caught) {
      setResult(null)
      setClientHints(null)
      setError(caught instanceof Error ? caught.message : 'Unable to inspect this browser.')
    }
  }

  const handleRequestDetailedHints = async () => {
    const userAgentData = getUserAgentData()
    if (!userAgentData?.getHighEntropyValues) return
    setRequestingHints(true)
    try {
      const detailedValues = await userAgentData.getHighEntropyValues(highEntropyHintNames)
      setClientHints(normalizeUserAgentClientHints({ ...userAgentData, ...(detailedValues as object) }))
      setHintStatus('Optional high-entropy hints were returned by the browser. Availability depends on browser policy and settings.')
    } catch {
      setHintStatus('The browser did not provide the optional detailed hints; its policy or settings may restrict them.')
    } finally {
      setRequestingHints(false)
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      <ToolPanel>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="user-agent-input" className="mb-2 block font-medium text-primary">User-agent string</label>
            <textarea
              id="user-agent-input"
              name="userAgent"
              value={userAgent}
              onChange={event => {
                setUserAgent(event.target.value)
                setResult(null)
                setError(null)
                setClientHints(null)
                setHintStatus(null)
              }}
              maxLength={MAX_USER_AGENT_LENGTH}
              rows={4}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={error !== null}
              aria-describedby="user-agent-help user-agent-feedback"
              className={`w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-primary ${focusClass}`}
              placeholder="Paste a browser user-agent string"
            />
            <p id="user-agent-help" className="mt-2 text-sm text-secondary">
              Parsing runs locally in your browser. User-agent strings are spoofable, and uncommon clients may be classified as unknown.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={`rounded-lg bg-primary px-4 py-2 text-white transition hover:opacity-90 ${focusClass}`}>
              Parse user agent
            </button>
            <button type="button" onClick={handleCurrentBrowser} className={`rounded-lg border border-border px-4 py-2 text-primary transition hover:bg-hover ${focusClass}`}>
              Use my browser
            </button>
            <button type="button" onClick={handleExample} className={`rounded-lg border border-border px-4 py-2 text-primary transition hover:bg-hover ${focusClass}`}>
              Load example
            </button>
          </div>
          <div
            id="user-agent-feedback"
            role={error ? 'alert' : 'status'}
            aria-live={error ? 'assertive' : 'polite'}
            className={`min-h-6 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}
          >
            {error ?? (result ? 'Parsed locally. Treat the reported client details as an estimate.' : 'No network requests are made.')}
          </div>
        </form>
      </ToolPanel>

      {result && (
        <ToolPanel>
          <section aria-labelledby="user-agent-result-heading" className="space-y-4">
            <h2 id="user-agent-result-heading" className="font-medium text-primary">Parsed details</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              {([
                ['Browser', result.browser.name, result.browser.version],
                ['Engine', result.engine.name, result.engine.version],
                ['Operating system', result.os.name, result.os.version],
                ['Device', result.device.type, [result.device.vendor, result.device.model].filter(Boolean).join(' ') || null]
              ] as const).map(([label, name, version]) => (
                <div key={label} className="rounded-lg border border-border p-3">
                  <dt className="text-sm text-secondary">{label}</dt>
                  <dd className="mt-1 font-medium text-primary">
                    {name ?? 'Unknown'}{version ? <span className="font-normal text-secondary"> · {version}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>

            {hintStatus && (
              <section aria-labelledby="client-hints-heading" className="space-y-3 border-t border-border pt-4">
                <div>
                  <h3 id="client-hints-heading" className="font-medium text-primary">Browser Client Hints</h3>
                  <p className="mt-1 text-sm text-secondary">Structured hints can supplement reduced User-Agent strings. They are read locally and may not be available in every browser.</p>
                </div>
                {clientHints && (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-3">
                      <dt className="text-sm text-secondary">Brands</dt>
                      <dd className="mt-1 break-words text-sm text-primary">{clientHints.brands.map(({ brand, version }) => `${brand} ${version}`).join(', ') || 'Not reported'}</dd>
                    </div>
                    <div className="rounded-lg border border-border p-3">
                      <dt className="text-sm text-secondary">Platform</dt>
                      <dd className="mt-1 text-sm text-primary">{clientHints.platform || 'Not reported'}</dd>
                    </div>
                    <div className="rounded-lg border border-border p-3">
                      <dt className="text-sm text-secondary">Mobile</dt>
                      <dd className="mt-1 text-sm text-primary">{clientHints.mobile ? 'Yes' : 'No'}</dd>
                    </div>
                    {(clientHints.architecture || clientHints.bitness || clientHints.model || clientHints.platformVersion || clientHints.fullVersionList) && (
                      <div className="rounded-lg border border-border p-3 sm:col-span-2">
                        <dt className="text-sm text-secondary">Optional detailed hints</dt>
                        <dd className="mt-1 break-words text-sm text-primary">
                          {[clientHints.architecture && `Architecture: ${clientHints.architecture}`, clientHints.bitness && `Bitness: ${clientHints.bitness}`, clientHints.model && `Model: ${clientHints.model}`, clientHints.platformVersion && `Platform version: ${clientHints.platformVersion}`, clientHints.fullVersionList && `Full versions: ${clientHints.fullVersionList.map(({ brand, version }) => `${brand} ${version}`).join(', ')}`].filter(Boolean).join(' · ')}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
                <p role="status" aria-live="polite" className="text-sm text-secondary">{hintStatus}</p>
                {clientHints && getUserAgentData()?.getHighEntropyValues && !clientHints.fullVersionList && (
                  <div className="space-y-2">
                    <button type="button" onClick={handleRequestDetailedHints} disabled={requestingHints} className={`rounded-lg border border-border px-4 py-2 text-primary transition hover:bg-hover disabled:cursor-wait disabled:opacity-60 ${focusClass}`}>
                      {requestingHints ? 'Requesting details…' : 'Request optional details'}
                    </button>
                    <p className="text-xs text-secondary">Detailed hints can reveal more identifying information; request them only when needed.</p>
                  </div>
                )}
              </section>
            )}

            <details>
              <summary className="cursor-pointer text-sm text-secondary">Show structured result</summary>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-input p-3 text-xs text-primary" aria-label="Structured parser result">
                {JSON.stringify({ ...result, ...(clientHints ? { clientHints } : {}) }, null, 2)}
              </pre>
            </details>
          </section>
        </ToolPanel>
      )}
    </div>
  )
}
