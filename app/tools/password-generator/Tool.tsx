'use client'

import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { ToolOptions } from '@/app/tools/types'
import { tool } from './definition'
import { estimateEntropyBits, run } from './logic'

const CHARACTER_OPTIONS = [
  { key: 'uppercase', label: 'Uppercase letters', sample: 'A–Z' },
  { key: 'lowercase', label: 'Lowercase letters', sample: 'a–z' },
  { key: 'numbers', label: 'Numbers', sample: '0–9' },
  { key: 'symbols', label: 'Symbols', sample: '!@#$…' },
] as const

export default function Tool() {
  const [options, setOptions] = useState<ToolOptions>(() => ({ ...tool.defaultOptions }))
  const [passwords, setPasswords] = useState<string[]>([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState('')

  const entropyBits = useMemo(() => {
    try {
      return estimateEntropyBits(options)
    } catch {
      return null
    }
  }, [options])

  function updateOption(key: string, value: string) {
    setOptions(previous => ({ ...previous, [key]: value }))
    setPasswords([])
    setError('')
    setCopied('')
    setStatus('Settings changed. Generate again to create passwords with these settings.')
  }

  function generate(event?: FormEvent) {
    event?.preventDefault()
    setError('')
    setStatus('')
    setCopied('')
    try {
      const result = run('', options)
      const generated = result.split('\n')
      setPasswords(generated)
      setStatus(`${generated.length} password${generated.length === 1 ? '' : 's'} generated locally.`)
    } catch (cause) {
      setPasswords([])
      setError(cause instanceof Error ? cause.message : 'Could not generate passwords.')
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      setError('')
      setStatus(label === 'all' ? 'All generated passwords copied.' : `Password ${label} copied.`)
    } catch {
      setCopied('')
      setError('Clipboard access was denied by this browser.')
    }
  }

  function clearResults() {
    setPasswords([])
    setError('')
    setCopied('')
    setStatus('Generated passwords cleared from this page.')
  }

  return (
    <div className="space-y-4">
      <p role="note" className="rounded-xl border border-amber-400/50 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        Privacy: passwords are generated in this browser and are not saved or sent. Copy them only when you are ready to store them securely.
      </p>

      <form onSubmit={generate} className="tool-panel space-y-5 p-4 sm:p-5">
        <div>
          <h2 className="text-base font-semibold text-primary">Password settings</h2>
          <p className="mt-1 text-sm text-secondary">Choose the length, quantity, and character types for your new passwords.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="password-generator-length" className="mb-1.5 block text-sm font-medium text-primary">Length per password</label>
            <div className="flex items-center gap-3">
              <input id="password-generator-length" type="number" min="8" max="256" step="1" required value={options.length}
                onChange={event => updateOption('length', event.currentTarget.value)} aria-describedby="password-generator-length-hint"
                className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-primary focus:border-[#595be7] focus:outline-none" />
              <span className="shrink-0 text-sm text-secondary">characters</span>
            </div>
            <p id="password-generator-length-hint" className="mt-1.5 text-xs leading-5 text-secondary">8–256 characters. NIST requires at least 15 for single-factor passwords (8 for MFA) and recommends verifier support for 64+.</p>
          </div>
          <div>
            <label htmlFor="password-generator-count" className="mb-1.5 block text-sm font-medium text-primary">Number of passwords</label>
            <input id="password-generator-count" type="number" min="1" max="100" step="1" required value={options.count}
              onChange={event => updateOption('count', event.currentTarget.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-primary focus:border-[#595be7] focus:outline-none" />
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-primary">Character types <span className="font-normal text-secondary">(each selected type is included)</span></legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {CHARACTER_OPTIONS.map(({ key, label, sample }) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-panel px-3 py-2 text-sm text-primary">
                <input type="checkbox" checked={options[key] === 'true'} onChange={event => updateOption(key, String(event.currentTarget.checked))} className="h-4 w-4 shrink-0 accent-[#595be7]" />
                <span>{label}</span><span className="ml-auto text-xs text-secondary">{sample}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-primary">
          <input type="checkbox" checked={options.excludeAmbiguous === 'true'} onChange={event => updateOption('excludeAmbiguous', String(event.currentTarget.checked))} className="h-4 w-4 shrink-0 accent-[#595be7]" />
          Exclude look-alike characters (I, l, 1, O, 0, |)
        </label>

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-secondary" aria-label="Estimated entropy per password">
            {entropyBits === null ? 'Select at least one character type to estimate strength.' : <>Estimated search space: <strong className="font-semibold text-primary">{entropyBits.toFixed(1)} bits</strong> per password</>}
          </p>
          <button type="submit" className="btn btn-primary min-h-11 justify-center px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Generate passwords</button>
        </div>
      </form>

      <p role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} aria-atomic="true" className={`min-h-5 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
        {error || status || 'Generated passwords stay on this page until cleared or you leave.'}
      </p>

      {passwords.length > 0 && (
        <section aria-labelledby="password-generator-results-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="password-generator-results-heading" className="text-base font-semibold text-primary">Generated passwords</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copy(passwords.join('\n'), 'all')} className="btn btn-outline min-h-10 text-sm"><i className={`fa-solid ${copied === 'all' ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied === 'all' ? 'Copied all' : 'Copy all'}</button>
              <button type="button" onClick={clearResults} className="btn btn-outline min-h-10 text-sm"><i className="fa-solid fa-eraser" aria-hidden="true" />Clear</button>
            </div>
          </div>
          <ol className="grid gap-2">
            {passwords.map((password, index) => {
              const label = String(index + 1)
              return (
                <li key={`${label}-${password}`} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-panel p-3 sm:gap-3 sm:p-4">
                  <span aria-hidden="true" className="w-7 shrink-0 text-right text-xs text-secondary">{label}.</span>
                  <output aria-label={`Generated password ${label}`} className="min-w-0 flex-1 select-all break-all font-mono text-sm leading-6 text-primary">{password}</output>
                  <button type="button" onClick={() => void copy(password, label)} aria-label={`Copy password ${label}`} className="btn btn-outline min-h-10 shrink-0 px-3 text-xs"><i className={`fa-solid ${copied === label ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied === label ? 'Copied' : 'Copy'}</button>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}
