'use client'

import { useState } from 'react'
import { run } from './logic'

const FREQUENCIES = ['', 'always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never']

export default function Tool() {
  const [urls, setUrls] = useState('')
  const [changeFrequency, setChangeFrequency] = useState('')
  const [priority, setPriority] = useState('')
  const [lastModified, setLastModified] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const urlCount = urls.split(/\r?\n/).filter(line => line.trim()).length

  function generate() {
    setError('')
    setOutput('')
    setCopied(false)
    try {
      setOutput(run(urls, { changeFrequency, priority, lastModified }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not generate the sitemap.')
    }
  }

  function clear() {
    setUrls('')
    setChangeFrequency('')
    setPriority('')
    setLastModified('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  async function copy() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function download() {
    if (!output) return
    const file = URL.createObjectURL(new Blob([output], { type: 'application/xml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = file
    anchor.download = 'sitemap.xml'
    anchor.click()
    URL.revokeObjectURL(file)
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="sitemap-urls" className="text-sm font-semibold text-primary">Page URLs</label>
          <button type="button" onClick={() => { setUrls('https://example.com/\nhttps://example.com/about'); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
        </div>
        <p id="sitemap-help" className="mb-3 text-xs leading-5 text-secondary">Enter one absolute HTTP(S) URL per line. All pages must use the same host; duplicates are removed automatically.</p>
        <textarea
          id="sitemap-urls"
          value={urls}
          onChange={event => setUrls(event.target.value)}
          spellCheck={false}
          aria-describedby="sitemap-help sitemap-count"
          placeholder={'https://example.com/\nhttps://example.com/about'}
          onKeyDown={event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault()
              generate()
            }
          }}
          className="min-h-56 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span id="sitemap-count" aria-live="polite" className="text-xs text-secondary">{urlCount.toLocaleString()} {urlCount === 1 ? 'URL' : 'URLs'} entered · Ctrl/⌘ + Enter to generate</span>
          <button type="button" onClick={clear} className="text-xs text-secondary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7]">Clear</button>
        </div>
      </section>

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="sitemap-options-heading">
        <div className="mb-4">
          <h2 id="sitemap-options-heading" className="text-sm font-semibold text-primary">Optional page metadata</h2>
          <p className="mt-1 text-xs leading-5 text-secondary">Leave fields empty to omit them. Only add last modified dates when they are accurate; search engines may ignore priority and change frequency.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="sitemap-frequency" className="mb-1.5 block text-xs font-medium text-secondary">Change frequency</label>
            <select id="sitemap-frequency" value={changeFrequency} onChange={event => setChangeFrequency(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30">
              {FREQUENCIES.map(value => <option key={value || 'omit'} value={value}>{value || 'Omit tag'}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sitemap-priority" className="mb-1.5 block text-xs font-medium text-secondary">Page priority (0–1)</label>
            <input id="sitemap-priority" type="number" min="0" max="1" step="0.01" value={priority} onChange={event => setPriority(event.target.value)} placeholder="Omit tag" className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30" />
          </div>
          <div>
            <label htmlFor="sitemap-lastmod" className="mb-1.5 block text-xs font-medium text-secondary">Last modified</label>
            <input id="sitemap-lastmod" type="date" value={lastModified} onChange={event => setLastModified(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30" />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-secondary">Generated locally in your browser · Maximum 50,000 unique URLs</p>
        <button type="button" onClick={generate} className="btn btn-primary min-h-11 px-6 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7]"><i className="fa-solid fa-sitemap" aria-hidden="true" />Generate sitemap</button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="sitemap-output-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="sitemap-output-heading" className="text-sm font-semibold text-primary">XML sitemap</h2>
          <span className="text-xs text-secondary">{output ? `${output.length.toLocaleString()} characters` : 'Ready when you are'}</span>
        </div>
        <textarea aria-label="Generated XML sitemap" value={output} readOnly spellCheck={false} placeholder="Your sitemap.xml will appear here…" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-xs leading-5 text-primary placeholder:text-secondary focus:outline-none" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={copy} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy XML'}</button>
          <button type="button" onClick={download} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download sitemap.xml</button>
        </div>
      </section>
    </div>
  )
}
