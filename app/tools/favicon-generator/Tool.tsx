'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { tool } from './definition'
import { getInstallSnippet, run } from './logic'

const DEFAULT_FOREGROUND = tool.defaultOptions.foreground
const DEFAULT_BACKGROUND = tool.defaultOptions.background
const DEFAULT_SHAPE = tool.defaultOptions.shape === 'circle' ? 'circle' : 'rounded'
const PREVIEW_SIZES = [16, 32, 48] as const

type Shape = 'rounded' | 'circle'

function iconButtonClass(active: boolean) {
  return `flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#595be7] ${active ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border bg-input text-secondary hover:text-primary'}`
}

export default function Tool() {
  const [label, setLabel] = useState(tool.exampleInput)
  const [foreground, setForeground] = useState(DEFAULT_FOREGROUND)
  const [background, setBackground] = useState(DEFAULT_BACKGROUND)
  const [shape, setShape] = useState<Shape>(DEFAULT_SHAPE)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<'svg' | 'html' | ''>('')
  const svgData = useMemo(() => output ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(output)}` : '', [output])
  const installSnippet = getInstallSnippet()

  function generate() {
    setError('')
    setCopied('')
    try {
      setOutput(run(label, { foreground, background, shape }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not generate this favicon.')
    }
  }

  function clear() {
    setLabel('')
    setForeground(DEFAULT_FOREGROUND)
    setBackground(DEFAULT_BACKGROUND)
    setShape(DEFAULT_SHAPE)
    setOutput('')
    setError('')
    setCopied('')
  }

  async function copy(value: string, kind: 'svg' | 'html') {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(kind)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadSvg() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'image/svg+xml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'favicon.svg'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="tool-panel space-y-4 p-4 sm:p-5" aria-labelledby="favicon-controls-heading">
          <div>
            <h2 id="favicon-controls-heading" className="text-base font-semibold text-primary">Design your favicon</h2>
            <p className="mt-1 text-sm text-secondary">Create a lightweight, scalable SVG from up to three characters.</p>
          </div>

          <div>
            <label htmlFor="favicon-label" className="mb-1.5 block text-sm font-medium text-primary">Letter or short mark</label>
            <input
              id="favicon-label"
              type="text"
              value={label}
              maxLength={4096}
              onChange={event => setLabel(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  generate()
                }
              }}
              aria-describedby="favicon-label-help"
              placeholder="e.g. DH"
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 text-base text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30"
            />
            <p id="favicon-label-help" className="mt-1 text-xs text-secondary">The first three Unicode characters are used; an empty label becomes “D”. {label.length.toLocaleString()} / 4,096 characters.</p>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-primary">Colors</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-input px-3">
                <input id="favicon-foreground" type="color" value={foreground} onChange={event => setForeground(event.target.value)} className="h-9 w-11 cursor-pointer rounded border-0 bg-transparent p-0" />
                <label htmlFor="favicon-foreground" className="min-w-0 text-sm text-primary">Mark color <span className="block font-mono text-xs text-secondary">{foreground}</span></label>
              </div>
              <div className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-input px-3">
                <input id="favicon-background" type="color" value={background} onChange={event => setBackground(event.target.value)} className="h-9 w-11 cursor-pointer rounded border-0 bg-transparent p-0" />
                <label htmlFor="favicon-background" className="min-w-0 text-sm text-primary">Background <span className="block font-mono text-xs text-secondary">{background}</span></label>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-primary">Background shape</legend>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Background shape">
              <button type="button" aria-pressed={shape === 'rounded'} onClick={() => setShape('rounded')} className={iconButtonClass(shape === 'rounded')}><i className="fa-regular fa-square" aria-hidden="true" />Rounded square</button>
              <button type="button" aria-pressed={shape === 'circle'} onClick={() => setShape('circle')} className={iconButtonClass(shape === 'circle')}><i className="fa-regular fa-circle" aria-hidden="true" />Circle</button>
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <button type="button" onClick={generate} className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Generate favicon</button>
            <button type="button" onClick={clear} className="btn btn-outline min-h-11 px-4 text-sm">Reset</button>
            <span className="text-xs text-secondary">Ctrl/⌘ + Enter to generate</span>
          </div>
        </section>

        <section className="tool-panel min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="favicon-result-heading">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="favicon-result-heading" className="text-base font-semibold text-primary">Favicon preview</h2>
              <span role="status" className="text-xs text-secondary">{output ? 'SVG ready' : 'Generate to preview'}</span>
            </div>
            <p className="mt-1 text-sm text-secondary">Check legibility at common browser-tab and shortcut sizes.</p>
          </div>

          {svgData ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Favicon size previews">
              {PREVIEW_SIZES.map(size => (
                <div key={size} className="flex min-h-28 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-panel p-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white shadow-sm">
                    <Image src={svgData} width={size} height={size} unoptimized alt={size === 16 ? `Favicon preview, ${size} by ${size} pixels` : ''} aria-hidden={size !== 16} className="max-h-12 max-w-12" />
                  </div>
                  <span className="text-xs text-secondary">{size} × {size} px</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-border bg-panel px-5 text-center text-sm text-secondary">Your icon previews will appear here after generation.</div>
          )}

          {output && (
            <div className="space-y-3 border-t border-border pt-4">
              <div>
                <h3 className="text-sm font-semibold text-primary">Add it to your page</h3>
                <p className="mt-1 text-xs leading-5 text-secondary">Save the download as <code className="rounded bg-input px-1">favicon.svg</code> at your site root, then add this line inside <code className="rounded bg-input px-1">&lt;head&gt;</code>:</p>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-border bg-input-readonly p-3 text-xs leading-5 text-primary"><code>{installSnippet}</code></pre>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void copy(output, 'svg')} className="btn btn-outline min-h-10 text-sm"><i className={`fa-solid ${copied === 'svg' ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied === 'svg' ? 'Copied SVG' : 'Copy SVG'}</button>
                <button type="button" onClick={downloadSvg} className="btn btn-outline min-h-10 text-sm"><i className="fa-solid fa-download" aria-hidden="true" />Download SVG</button>
                <button type="button" onClick={() => void copy(installSnippet, 'html')} className="btn btn-outline min-h-10 text-sm"><i className={`fa-solid ${copied === 'html' ? 'fa-check' : 'fa-code'}`} aria-hidden="true" />{copied === 'html' ? 'Copied HTML' : 'Copy HTML'}</button>
              </div>
              <details>
                <summary className="cursor-pointer text-sm font-medium text-primary">SVG source</summary>
                <textarea aria-label="Generated SVG source" value={output} readOnly spellCheck={false} className="mt-2 max-h-48 min-h-24 w-full rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs text-primary focus:outline-none" />
              </details>
            </div>
          )}
        </section>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
      <p className="text-xs text-secondary">Generation runs locally in your browser. This tool creates an SVG favicon and its install markup; it does not create PNG, ICO or platform-specific app icons.</p>
    </div>
  )
}
