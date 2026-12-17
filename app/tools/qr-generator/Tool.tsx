'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { getContrastRatio, run } from './logic'

const CORRECTION_LEVELS = [
  { value: 'L', label: 'L — baixo', recovery: '≈7% dos codewords' },
  { value: 'M', label: 'M — médio (padrão)', recovery: '≈15% dos codewords' },
  { value: 'Q', label: 'Q — alto', recovery: '≈25% dos codewords' },
  { value: 'H', label: 'H — máximo', recovery: '≈30% dos codewords' },
]

export default function Tool() {
  const [value, setValue] = useState('')
  const [errorCorrection, setErrorCorrection] = useState('M')
  const [margin, setMargin] = useState(4)
  const [scale, setScale] = useState(4)
  const [foreground, setForeground] = useState('#000000')
  const [background, setBackground] = useState('#ffffff')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const previewUrl = useMemo(() => output ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(output)}` : '', [output])
  const payloadBytes = new TextEncoder().encode(value).length
  const contrastRatio = getContrastRatio(foreground, background)
  const contrastIsLow = contrastRatio < 4.5
  const level = CORRECTION_LEVELS.find(item => item.value === errorCorrection)!

  function invalidateResult() {
    setOutput('')
    setError('')
    setCopied(false)
  }

  async function generate() {
    setError('')
    setCopied(false)
    setBusy(true)
    try {
      const svg = await run(value, {
        errorCorrection,
        margin: String(margin),
        scale: String(scale),
        foreground,
        background,
      })
      setOutput(svg)
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not generate this QR Code.')
    } finally {
      setBusy(false)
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
    anchor.download = 'qr-code.svg'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }

  function clear() {
    setValue('')
    invalidateResult()
  }

  return (
    <div className="space-y-4">
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="tool-panel min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="qr-input-heading">
          <h2 id="qr-input-heading" className="text-base font-semibold text-primary">QR Code content and style</h2>
          <div>
            <label htmlFor="qr-content" className="mb-1.5 block text-sm font-medium text-primary">Text or URL to encode</label>
            <textarea
              id="qr-content"
              value={value}
              onChange={event => { setValue(event.target.value); invalidateResult() }}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  void generate()
                }
              }}
              spellCheck={false}
              aria-describedby="qr-content-help"
              placeholder="https://example.com"
              className="min-h-28 w-full resize-y rounded-xl border border-border bg-input p-3 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30"
            />
            <p id="qr-content-help" className="mt-1 flex flex-wrap justify-between gap-1 text-xs text-secondary">
              <span>Up to 1,200 UTF-8 bytes. Content stays in this browser.</span>
              <span>{value.length.toLocaleString()} characters · {payloadBytes.toLocaleString()} bytes</span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qr-correction" className="mb-1.5 block text-sm font-medium text-primary">Error correction</label>
              <select id="qr-correction" value={errorCorrection} onChange={event => { setErrorCorrection(event.target.value); invalidateResult() }} className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-sm text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/30">
                {CORRECTION_LEVELS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <p className="mt-1 text-xs text-secondary">{level.recovery} can be restored if damaged or obscured.</p>
            </div>
            <div>
              <label htmlFor="qr-margin" className="mb-1.5 block text-sm font-medium text-primary">Quiet zone: {margin} modules</label>
              <input id="qr-margin" type="range" min="0" max="16" step="1" value={margin} onChange={event => { setMargin(Number(event.target.value)); invalidateResult() }} className="min-h-11 w-full accent-[#595be7]" />
              <p className="mt-1 text-xs text-secondary">Clear space around the code helps scanners detect its edge.</p>
            </div>
            <div>
              <label htmlFor="qr-scale" className="mb-1.5 block text-sm font-medium text-primary">Module scale: {scale} px</label>
              <input id="qr-scale" type="range" min="1" max="16" step="1" value={scale} onChange={event => { setScale(Number(event.target.value)); invalidateResult() }} className="min-h-11 w-full accent-[#595be7]" />
              <p className="mt-1 text-xs text-secondary">Sets nominal SVG size per module; the downloaded code remains vector-scalable.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="qr-foreground" className="mb-1.5 block text-sm font-medium text-primary">Modules</label>
                <input id="qr-foreground" type="color" value={foreground} onChange={event => { setForeground(event.target.value); invalidateResult() }} className="h-11 w-full cursor-pointer rounded-lg border border-border bg-input p-1 focus:outline-none focus:ring-2 focus:ring-[#595be7]/30" />
                <span className="text-xs text-secondary">{foreground.toUpperCase()}</span>
              </div>
              <div>
                <label htmlFor="qr-background" className="mb-1.5 block text-sm font-medium text-primary">Background</label>
                <input id="qr-background" type="color" value={background} onChange={event => { setBackground(event.target.value); invalidateResult() }} className="h-11 w-full cursor-pointer rounded-lg border border-border bg-input p-1 focus:outline-none focus:ring-2 focus:ring-[#595be7]/30" />
                <span className="text-xs text-secondary">{background.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <p className="rounded-lg border border-border bg-panel px-3 py-2 text-xs text-secondary" role="status" aria-live="polite">
            Color contrast: <strong className="text-primary">{contrastRatio.toFixed(2)}:1</strong>. {contrastIsLow ? 'Low contrast may make scanning unreliable; use a darker foreground and lighter background.' : 'Good separation supports reliable scanning.'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void generate()} disabled={busy} className="btn btn-primary min-h-11 px-5 text-sm disabled:opacity-60"><i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-qrcode'}`} aria-hidden="true" />{busy ? 'Generating…' : 'Generate QR Code'}</button>
            <button type="button" onClick={clear} className="btn btn-outline min-h-11 px-4 text-sm">Clear content</button>
            <span className="text-xs text-secondary">Ctrl/⌘ + Enter to generate</span>
          </div>
        </section>

        <section className="tool-panel min-w-0 p-4 sm:p-5" aria-labelledby="qr-result-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="qr-result-heading" className="text-base font-semibold text-primary">QR Code preview</h2>
            <span role="status" className="text-xs text-secondary">{output ? 'Ready to preview or export' : 'No QR Code yet'}</span>
          </div>
          {previewUrl ? (
            <div className="flex min-h-64 items-center justify-center overflow-auto rounded-xl border border-border bg-white p-5" aria-label="QR Code preview area">
              <Image src={previewUrl} width={320} height={320} unoptimized alt="Generated QR Code preview" className="h-auto max-h-80 w-full max-w-80 object-contain" />
            </div>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-border bg-panel px-5 text-center text-sm text-secondary">Your generated QR Code will appear here.</div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copySvg()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied SVG' : 'Copy SVG'}</button>
            <button type="button" onClick={downloadSvg} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download SVG</button>
          </div>
          {output && <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-primary">SVG source</summary>
            <textarea aria-label="Generated QR Code SVG source" value={output} readOnly spellCheck={false} className="mt-2 max-h-48 min-h-24 w-full rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs text-primary focus:outline-none" />
          </details>}
        </section>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
