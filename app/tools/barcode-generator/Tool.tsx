'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { run } from './logic'

const FORMATS = [
  { value: 'code128', label: 'Code 128 — texto geral' },
  { value: 'code39', label: 'Code 39' },
  { value: 'ean13', label: 'EAN-13' },
  { value: 'ean8', label: 'EAN-8' },
  { value: 'upca', label: 'UPC-A' },
  { value: 'itf14', label: 'ITF-14' },
]

export default function Tool() {
  const [value, setValue] = useState('')
  const [format, setFormat] = useState('code128')
  const [scale, setScale] = useState(3)
  const [height, setHeight] = useState(12)
  const [quietZone, setQuietZone] = useState(10)
  const [includeText, setIncludeText] = useState(true)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const previewUrl = useMemo(() => output ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(output)}` : '', [output])

  function generate() {
    setError('')
    setCopied(false)
    try {
      setOutput(run(value, {
        format,
        scale: String(scale),
        height: String(height),
        quietZone: String(quietZone),
        includeText: String(includeText),
      }))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not generate this barcode.')
    }
  }

  async function copySvg() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadSvg() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'image/svg+xml;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'barcode.svg'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function clear() {
    setValue('')
    setOutput('')
    setError('')
    setCopied(false)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section className="tool-panel space-y-4 p-4 sm:p-5" aria-labelledby="barcode-input-heading">
          <h2 id="barcode-input-heading" className="text-base font-semibold text-primary">Barcode data and format</h2>
          <div>
            <label htmlFor="barcode-value" className="mb-1.5 block text-sm font-medium text-primary">Value to encode</label>
            <textarea
              id="barcode-value"
              value={value}
              onChange={event => setValue(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  generate()
                }
              }}
              spellCheck={false}
              maxLength={256}
              placeholder="e.g. DEMO-12345"
              aria-describedby="barcode-value-help"
              className="min-h-24 w-full resize-y rounded-xl border border-border bg-input p-3 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30"
            />
            <p id="barcode-value-help" className="mt-1 text-xs text-secondary">Up to 256 UTF-8 bytes. Leading and trailing spaces are preserved.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="barcode-format" className="mb-1.5 block text-sm font-medium text-primary">Symbology</label>
              <select id="barcode-format" value={format} onChange={event => setFormat(event.target.value)} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30">
                {FORMATS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="barcode-scale" className="mb-1.5 block text-sm font-medium text-primary">Width scale: {scale}×</label>
              <input id="barcode-scale" type="range" min="1" max="8" step="1" value={scale} onChange={event => setScale(Number(event.target.value))} className="min-h-11 w-full accent-[#595be7]" />
            </div>
            <div>
              <label htmlFor="barcode-height" className="mb-1.5 block text-sm font-medium text-primary">Bar height: {height} mm</label>
              <input id="barcode-height" type="range" min="5" max="40" step="1" value={height} onChange={event => setHeight(Number(event.target.value))} className="min-h-11 w-full accent-[#595be7]" />
            </div>
            <div>
              <label htmlFor="barcode-quiet-zone" className="mb-1.5 block text-sm font-medium text-primary">Quiet zone: {quietZone} modules per side</label>
              <input id="barcode-quiet-zone" type="range" min="0" max="20" step="1" value={quietZone} onChange={event => setQuietZone(Number(event.target.value))} aria-describedby="quiet-zone-help" className="min-h-11 w-full accent-[#595be7]" />
              <p id="quiet-zone-help" className="text-xs text-secondary">10 modules is the GS1-128 minimum.</p>
            </div>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={includeText} onChange={event => setIncludeText(event.target.checked)} className="h-4 w-4 rounded border-border accent-[#595be7] focus:ring-2 focus:ring-[#595be7]/30" />
            Show human-readable value below the bars
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={generate} className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-barcode" aria-hidden="true" />Generate barcode</button>
            <button type="button" onClick={clear} className="btn btn-outline min-h-11 px-4 text-sm">Clear</button>
            <span className="text-xs text-secondary">Ctrl/⌘ + Enter to generate</span>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="barcode-result-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="barcode-result-heading" className="text-base font-semibold text-primary">Generated barcode</h2>
            <span role="status" className="text-xs text-secondary">{output ? 'Ready to preview or export' : 'No barcode yet'}</span>
          </div>
          {previewUrl ? (
            <div className="flex min-h-48 items-center justify-center overflow-auto rounded-xl border border-border bg-white p-6" aria-label="Barcode preview area">
              <div className="relative h-40 w-full">
                <Image src={previewUrl} alt={`Generated ${format} barcode for ${value}`} fill unoptimized sizes="(max-width: 640px) 100vw, 640px" className="object-contain" />
              </div>
            </div>
          ) : (
            <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border bg-panel px-5 text-center text-sm text-secondary">Your barcode preview will appear here.</div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copySvg()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied SVG' : 'Copy SVG'}</button>
            <button type="button" onClick={downloadSvg} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download SVG</button>
          </div>
          {output && <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-primary">SVG source</summary>
            <textarea aria-label="Generated SVG source" value={output} readOnly spellCheck={false} className="mt-2 max-h-48 min-h-24 w-full rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs text-primary focus:outline-none" />
          </details>}
        </section>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
