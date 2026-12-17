'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { generateRobotsTxt } from './logic'

type AgentGroup = {
  id: number
  userAgent: string
  allowText: string
  disallowText: string
}

const initialGroups: AgentGroup[] = [{ id: 1, userAgent: '*', allowText: '', disallowText: '' }]
const fieldClass = 'mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-border-focus'
const textAreaClass = 'mt-1.5 min-h-24 w-full min-w-0 resize-y rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus'
const buttonClass = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary transition hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7] disabled:cursor-not-allowed disabled:opacity-50'

function pathList(value: string): string[] {
  return value.split(/\r\n|\n|\r/).filter(path => path.length > 0)
}

export default function Tool() {
  const [groups, setGroups] = useState<AgentGroup[]>(initialGroups)
  const [nextId, setNextId] = useState(2)
  const [sitemap, setSitemap] = useState('')
  const [crawlDelay, setCrawlDelay] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Add the crawler rules you need, then generate your robots.txt file.')
  const [copied, setCopied] = useState(false)

  function updateGroup(id: number, key: 'userAgent' | 'allowText' | 'disallowText', value: string) {
    setGroups(previous => previous.map(group => group.id === id ? { ...group, [key]: value } : group))
    clearOutput()
  }

  function clearOutput() {
    setOutput('')
    setError('')
    setCopied(false)
    setStatus('Settings changed. Generate the file again to update the output.')
  }

  function addGroup() {
    if (groups.length >= 100) return
    setGroups(previous => [...previous, { id: nextId, userAgent: 'Googlebot', allowText: '', disallowText: '' }])
    setNextId(previous => previous + 1)
    clearOutput()
  }

  function removeGroup(id: number) {
    if (groups.length <= 1) return
    setGroups(previous => previous.filter(group => group.id !== id))
    clearOutput()
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setCopied(false)
    try {
      const result = generateRobotsTxt(groups.map(({ userAgent, allowText, disallowText }) => ({
        userAgent,
        allow: pathList(allowText),
        disallow: pathList(disallowText),
      })), { sitemap, crawlDelay })
      setOutput(result)
      setStatus('Robots.txt generated locally. It is not uploaded or saved.')
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not generate robots.txt.')
      setStatus('')
    }
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      setError('')
      setStatus('Robots.txt copied to the clipboard.')
    } catch {
      setCopied(false)
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'robots.txt'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('robots.txt downloaded.')
  }

  function reset() {
    setGroups(initialGroups)
    setNextId(2)
    setSitemap('')
    setCrawlDelay('')
    setOutput('')
    setError('')
    setCopied(false)
    setStatus('Settings reset to one open crawler group.')
  }

  return (
    <div className="space-y-4">
      <p role="note" className="rounded-xl border border-amber-400/50 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        robots.txt is a public crawler request, not access control. Do not list confidential paths here. Crawl-delay is a non-standard extension and may be ignored by crawlers.
      </p>

      <form onSubmit={generate} className="tool-panel min-w-0 space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-primary">Crawler groups</h2>
            <p className="mt-1 text-sm leading-5 text-secondary">Each group applies its rules to the named crawler. Repeated user-agent groups are combined in the output.</p>
          </div>
          <button type="button" onClick={addGroup} disabled={groups.length >= 100} className={buttonClass}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Add crawler group
          </button>
        </div>

        <datalist id="robots-crawler-presets">
          <option value="Googlebot" /><option value="Bingbot" /><option value="Yandex" />
          <option value="GPTBot" /><option value="OAI-SearchBot" /><option value="ClaudeBot" />
          <option value="PerplexityBot" /><option value="Applebot" /><option value="*" />
        </datalist>

        <div className="space-y-4">
          {groups.map((group, index) => (
            <fieldset key={group.id} className="min-w-0 rounded-xl border border-border bg-panel p-3 sm:p-4">
              <legend className="sr-only">Crawler group {index + 1}</legend>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-primary">Group {index + 1}</h3>
                <button type="button" onClick={() => removeGroup(group.id)} disabled={groups.length <= 1} aria-label={`Remove crawler group ${index + 1}`} className={`${buttonClass} min-h-9 px-2.5 text-xs`}>
                  <i className="fa-solid fa-trash" aria-hidden="true" /> Remove
                </button>
              </div>
              <label htmlFor={`robots-agent-${group.id}`} className="block text-sm font-medium text-primary">User-agent</label>
              <input
                id={`robots-agent-${group.id}`}
                type="text"
                list="robots-crawler-presets"
                required
                maxLength={80}
                value={group.userAgent}
                onChange={event => updateGroup(group.id, 'userAgent', event.currentTarget.value)}
                aria-describedby={`robots-agent-hint-${group.id}`}
                className={fieldClass}
                placeholder="e.g. Googlebot or *"
              />
              <p id={`robots-agent-hint-${group.id}`} className="mt-1 text-xs leading-5 text-secondary">Use * for all crawlers, or an RFC 9309 product token (letters, underscores, hyphens).</p>

              <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor={`robots-allow-${group.id}`} className="block text-sm font-medium text-primary">Allowed paths <span className="font-normal text-secondary">(one per line)</span></label>
                  <textarea id={`robots-allow-${group.id}`} value={group.allowText} onChange={event => updateGroup(group.id, 'allowText', event.currentTarget.value)} spellCheck={false} placeholder="/public/" aria-describedby={`robots-allow-hint-${group.id}`} className={textAreaClass} />
                  <p id={`robots-allow-hint-${group.id}`} className="mt-1 text-xs text-secondary">Paths start with /; exact Allow/Disallow conflicts favor Allow.</p>
                </div>
                <div className="min-w-0">
                  <label htmlFor={`robots-disallow-${group.id}`} className="block text-sm font-medium text-primary">Blocked paths <span className="font-normal text-secondary">(one per line)</span></label>
                  <textarea id={`robots-disallow-${group.id}`} value={group.disallowText} onChange={event => updateGroup(group.id, 'disallowText', event.currentTarget.value)} spellCheck={false} placeholder="/admin/&#10;/private/" aria-describedby={`robots-disallow-hint-${group.id}`} className={textAreaClass} />
                  <p id={`robots-disallow-hint-${group.id}`} className="mt-1 text-xs text-secondary">Blocked paths are still publicly discoverable in this file.</p>
                </div>
              </div>
            </fieldset>
          ))}
        </div>

        <section aria-labelledby="robots-global-options-heading" className="grid min-w-0 gap-4 border-t border-border pt-4 md:grid-cols-2">
          <div className="min-w-0">
            <h3 id="robots-global-options-heading" className="text-sm font-semibold text-primary">Site-wide directives</h3>
            <label htmlFor="robots-sitemap" className="mt-3 block text-sm font-medium text-primary">Sitemap URLs <span className="font-normal text-secondary">(one absolute HTTP(S) URL per line)</span></label>
            <textarea id="robots-sitemap" value={sitemap} onChange={event => { setSitemap(event.currentTarget.value); clearOutput() }} spellCheck={false} placeholder="https://example.com/sitemap.xml" className={textAreaClass} />
          </div>
          <div className="min-w-0">
            <label htmlFor="robots-crawl-delay" className="block text-sm font-medium text-primary">Crawl-delay <span className="font-normal text-secondary">(seconds; optional)</span></label>
            <input id="robots-crawl-delay" type="number" min="0" max="86400" step="1" value={crawlDelay} onChange={event => { setCrawlDelay(event.currentTarget.value); clearOutput() }} placeholder="Not set" className={fieldClass} />
            <p className="mt-1 text-xs leading-5 text-secondary">When set, included in every crawler group. This extension is not part of RFC 9309 and support varies.</p>
          </div>
        </section>

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} aria-atomic="true" className={`min-h-5 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
            {error || status}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary min-h-11 justify-center px-4 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Generate robots.txt</button>
            <button type="button" onClick={reset} className={buttonClass}><i className="fa-solid fa-rotate-left" aria-hidden="true" />Reset</button>
          </div>
        </div>
      </form>

      {output && (
        <section aria-labelledby="robots-output-heading" className="tool-panel min-w-0 space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="robots-output-heading" className="text-base font-semibold text-primary">Generated robots.txt</h2>
              <p className="mt-1 text-sm text-secondary">Save this file at the root of the relevant host, for example https://example.com/robots.txt.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyOutput()} className={buttonClass}><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
              <button type="button" onClick={downloadOutput} className={buttonClass}><i className="fa-solid fa-download" aria-hidden="true" />Download .txt</button>
            </div>
          </div>
          <textarea aria-label="Generated robots.txt file" value={output} readOnly spellCheck={false} className="min-h-56 w-full resize-y rounded-lg border border-border bg-input-readonly p-3 font-mono text-sm leading-6 text-primary focus:outline-none focus:ring-2 focus:ring-border-focus" />
        </section>
      )}
    </div>
  )
}
