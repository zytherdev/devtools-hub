'use client'

import { useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { tool } from './definition'
import { calculate, splitSubnet, type SubnetResult } from './logic'

const SAMPLE = tool.exampleInput

export default function Tool() {
  const [input, setInput] = useState(SAMPLE)
  const [result, setResult] = useState<SubnetResult | null>(null)
  const [error, setError] = useState('')
  const [splitPrefix, setSplitPrefix] = useState('')
  const [splitPage, setSplitPage] = useState(0)

  function process(value = input) {
    setError('')
    setResult(null)
    setSplitPrefix('')
    setSplitPage(0)
    try {
      const calculated = calculate(value)
      setResult(calculated)
      const maxPrefix = calculated.version === 4 ? 32 : 128
      setSplitPrefix(calculated.prefixLength < maxPrefix ? String(calculated.prefixLength + 1) : '')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not calculate this subnet.')
    }
  }

  function updateInput(value: string) {
    setInput(value)
    setError('')
    setResult(null)
    setSplitPrefix('')
    setSplitPage(0)
  }

  const fields: Array<[string, string]> = result?.version === 4
    ? [
        ['IP version', 'IPv4'],
        ['Prefix length', `/${result.prefixLength}`],
        ['Network address', result.networkAddress],
        [result.prefixLength <= 30 ? 'Broadcast address' : 'Range end (no broadcast for /31 or /32)', result.broadcastAddress],
        ['Subnet mask', result.subnetMask],
        ['Wildcard mask', result.wildcardMask],
        ['First usable address', result.firstUsableAddress],
        ['Last usable address', result.lastUsableAddress],
        ['Total addresses', result.totalAddresses],
        ['Usable host count', result.usableHostCount],
        ['Input is network address', result.isNetworkAddress ? 'Yes' : 'No'],
        ['Input is broadcast address', result.prefixLength <= 30 ? (result.isBroadcastAddress ? 'Yes' : 'No') : 'Not applicable for /31 or /32'],
      ]
    : result
      ? [
          ['IP version', 'IPv6'],
          ['Prefix length', `/${result.prefixLength}`],
          ['Network address', result.networkAddress],
          ['Last address', result.lastAddress],
          ['Total addresses', result.totalAddresses],
          ['Input is network address', result.isNetworkAddress ? 'Yes' : 'No'],
        ]
      : []

  const maxPrefix = result?.version === 4 ? 32 : 128
  const split = result && splitPrefix !== ''
    ? splitSubnet(result.input, Number(splitPrefix), splitPage)
    : null

  return (
    <div className="space-y-4">
      <ToolPanel className="p-4 sm:p-5">
        <form
          onSubmit={event => {
            event.preventDefault()
            process()
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor="subnet-cidr-input" className="mb-2 block text-sm font-semibold text-primary">
              IPv4 or IPv6 CIDR address
            </label>
            <input
              id="subnet-cidr-input"
              type="text"
              value={input}
              maxLength={64}
              required
              spellCheck={false}
              autoCapitalize="none"
              autoComplete="off"
              placeholder="192.168.1.10/24 or 2001:db8::1/64"
              onChange={event => updateInput(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  process()
                }
              }}
              className="w-full rounded-lg border border-border bg-input px-3 py-3 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
              aria-describedby={error ? 'subnet-cidr-help subnet-cidr-error' : 'subnet-cidr-help'}
              aria-invalid={Boolean(error)}
            />
            <p id="subnet-cidr-help" className="mt-2 text-xs text-secondary">
              Enter one address and prefix separated by a slash. Calculation stays on this device.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary text-sm">
              <i className="fa-solid fa-calculator" aria-hidden="true" /> Calculate subnet
            </button>
            <button type="button" onClick={() => { updateInput(SAMPLE); process(SAMPLE) }} className="btn btn-outline text-sm">
              Load example
            </button>
            <button type="button" onClick={() => { updateInput(''); setResult(null); setError('') }} className="btn btn-outline text-sm">
              Clear
            </button>
          </div>
        </form>
      </ToolPanel>

      {error && <p id="subnet-cidr-error" role="alert" className="rounded-lg border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      {result && (
        <section aria-live="polite" aria-labelledby="subnet-results-heading">
          <ToolPanel className="p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 id="subnet-results-heading" className="font-semibold text-primary">IPv{result.version} subnet results</h2>
              <span className="rounded-full bg-action px-3 py-1 text-xs text-action">{result.input}</span>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-lg border border-border bg-input px-3 py-2">
                  <dt className="text-xs text-secondary">{label}</dt>
                  <dd className="mt-1 break-all font-mono text-sm text-primary">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="font-semibold text-primary">Split into smaller subnets</h3>
              {result.prefixLength < maxPrefix ? (
                <>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="w-full sm:max-w-xs">
                      <label htmlFor="subnet-split-prefix" className="mb-2 block text-sm font-medium text-primary">
                        New prefix length
                      </label>
                      <select
                        id="subnet-split-prefix"
                        value={splitPrefix}
                        onChange={event => { setSplitPrefix(event.target.value); setSplitPage(0) }}
                        className="w-full rounded-lg border border-border bg-input px-3 py-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
                        aria-describedby="subnet-split-help"
                      >
                        {Array.from({ length: maxPrefix - result.prefixLength }, (_, index) => result.prefixLength + index + 1).map(prefix => (
                          <option key={prefix} value={prefix}>/{prefix}</option>
                        ))}
                      </select>
                      <p id="subnet-split-help" className="mt-2 text-xs text-secondary">
                        Choose a longer prefix to divide this block into equal-sized ranges.
                      </p>
                    </div>
                  </div>
                  {split && (
                    <>
                      <p className="mt-4 text-sm text-secondary">
                        {split.subnetCount} subnets of /{split.targetPrefixLength}; showing up to 16 ranges per page.
                      </p>
                      <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3" aria-label="Split subnet ranges">
                        {split.subnets.map((subnet, index) => (
                          <li key={subnet.networkAddress} className="min-w-0 rounded-lg border border-border bg-input px-3 py-2">
                            <span className="block text-xs text-secondary">Subnet {(BigInt(split.pageIndex) * BigInt(16) + BigInt(index) + BigInt(1)).toString()}</span>
                            <span className="mt-1 block break-all font-mono text-sm text-primary">{subnet.networkAddress}/{split.targetPrefixLength}</span>
                            <span className="block break-all font-mono text-xs text-secondary">Through {subnet.lastAddress}</span>
                          </li>
                        ))}
                      </ol>
                      <nav className="mt-4 flex flex-wrap items-center gap-3" aria-label="Subnet result pages">
                        <button
                          type="button"
                          className="btn btn-outline text-sm"
                          disabled={!split.hasPrevious}
                          onClick={() => setSplitPage(page => Math.max(0, page - 1))}
                        >
                          Previous ranges
                        </button>
                        <span className="text-sm text-secondary" aria-live="polite">
                          Page {(BigInt(split.pageIndex) + BigInt(1)).toString()} of {split.pageCount}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline text-sm"
                          disabled={!split.hasNext}
                          onClick={() => setSplitPage(page => page + 1)}
                        >
                          Next ranges
                        </button>
                      </nav>
                    </>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm text-secondary">This is already the narrowest prefix for IPv{result.version}; it cannot be split further.</p>
              )}
            </div>
          </ToolPanel>
        </section>
      )}

      <p role="status" className="text-xs text-secondary">
        Supports strict IPv4 and IPv6 CIDR addresses. IPv4 includes subnet and usable-host details; IPv6 includes address-range details without broadcast or usable-host fields.
      </p>
    </div>
  )
}
