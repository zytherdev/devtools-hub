'use client'

import { useState } from 'react'
import { compareTexts, type DiffResult, type DiffRow } from './logic'
import { tool } from './definition'

function rowTone(kind: DiffRow['kind']): string {
  if (kind === 'removed') return 'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/35 dark:text-red-100'
  if (kind === 'added') return 'border-green-300 bg-green-50 text-green-950 dark:border-green-800 dark:bg-green-950/35 dark:text-green-100'
  return 'border-transparent bg-input-readonly text-primary'
}

function lineNumber(value: number | null): string {
  return value === null ? '·' : String(value)
}

function rowLabel(kind: DiffRow['kind']): string {
  if (kind === 'removed') return '− Removed'
  if (kind === 'added') return '+ Added'
  return '= Unchanged'
}

function unifiedText(result: DiffResult): string {
  const lines = result.rows.map(row => `${row.kind === 'context' ? ' ' : row.kind === 'removed' ? '-' : '+'}${row.text}`)
  return ['--- Original', '+++ Updated', ...lines].join('\n')
}

export default function Tool() {
  const [original, setOriginal] = useState('')
  const [updated, setUpdated] = useState('')
  const [result, setResult] = useState<DiffResult | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function compare() {
    setError('')
    setCopied(false)
    try {
      setResult(compareTexts(original, updated))
    } catch (cause) {
      setResult(null)
      setError(cause instanceof Error ? cause.message : 'Could not compare these texts.')
    }
  }

  function editOriginal(value: string) {
    setOriginal(value)
    setResult(null)
    setError('')
    setCopied(false)
  }

  function editUpdated(value: string) {
    setUpdated(value)
    setResult(null)
    setError('')
    setCopied(false)
  }

  function loadExample() {
    const [before, after] = tool.exampleInput.split('\n---8<---\n')
    editOriginal(before ?? '')
    editUpdated(after ?? '')
  }

  function clear() {
    editOriginal('')
    editUpdated('')
  }

  async function copyResult() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(unifiedText(result))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      compare()
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="diff-original" className="text-sm font-semibold text-primary">Original text</label>
            <span className="text-xs text-secondary">{original.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="diff-original"
            value={original}
            onChange={event => editOriginal(event.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            aria-describedby="diff-original-help"
            placeholder="Paste or type the original version…"
            className="min-h-48 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none sm:min-h-64"
          />
          <p id="diff-original-help" className="mt-2 text-xs text-secondary">The first version; line endings are normalized during comparison.</p>
        </section>

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="diff-updated" className="text-sm font-semibold text-primary">Updated text</label>
            <span className="text-xs text-secondary">{updated.length.toLocaleString()} characters</span>
          </div>
          <textarea
            id="diff-updated"
            value={updated}
            onChange={event => editUpdated(event.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            aria-describedby="diff-updated-help"
            placeholder="Paste or type the updated version…"
            className="min-h-48 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none sm:min-h-64"
          />
          <p id="diff-updated-help" className="mt-2 text-xs text-secondary">The second version. Compare runs locally in your browser.</p>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={compare} className="btn btn-primary min-h-11 px-5 text-sm">
          <i className="fa-solid fa-code-compare" aria-hidden="true" />Compare texts
        </button>
        <button type="button" onClick={loadExample} className="btn btn-outline min-h-11 text-sm">Load example</button>
        <button type="button" onClick={clear} className="btn btn-outline min-h-11 text-sm">Clear</button>
        <span className="text-xs text-secondary">Ctrl/⌘ + Enter to compare</span>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      {result && (
        <section aria-labelledby="diff-result-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="diff-result-heading" className="text-base font-semibold text-primary">Comparison result</h2>
              <p role="status" aria-live="polite" className="mt-1 text-sm text-secondary">
                {result.unchanged ? 'No differences found.' : `${result.removed} removed · ${result.added} added`}
              </p>
            </div>
            <button type="button" onClick={copyResult} className="btn btn-outline min-h-10 text-sm">
              <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy unified diff'}
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-panel">
            <div className="grid grid-cols-2 border-b border-border bg-input-readonly text-sm font-semibold text-primary">
              <h3 className="border-r border-border px-3 py-2.5 sm:px-4">Original</h3>
              <h3 className="px-3 py-2.5 sm:px-4">Updated</h3>
            </div>
            <div className="hidden lg:block">
              {result.rows.length === 0 ? (
                <p className="px-4 py-3 text-sm text-secondary">Both texts are empty.</p>
              ) : (
                <div role="list" aria-label="Side-by-side diff with line numbers">
                  {result.rows.map((row, index) => (
                    <div key={`${index}-${row.kind}`} role="listitem" aria-label={`${rowLabel(row.kind).replace(/^[−+=]\s*/, '')}; original line ${lineNumber(row.originalLine)}, updated line ${lineNumber(row.updatedLine)}: ${row.text || 'blank line'}`} className="grid grid-cols-2 border-b border-border/60 last:border-b-0">
                      {(['original', 'updated'] as const).map(side => {
                        const line = side === 'original' ? row.originalLine : row.updatedLine
                        const visible = row.kind === 'context' || (side === 'original' ? row.kind === 'removed' : row.kind === 'added')
                        return (
                          <div key={side} className={`flex min-h-9 min-w-0 items-start border-border/60 px-2 py-1.5 font-mono text-xs leading-6 sm:px-3 sm:text-sm ${side === 'original' ? 'border-r' : ''} ${visible ? rowTone(row.kind) : 'bg-panel text-secondary'}`}>
                            {visible ? <>
                              <span aria-hidden="true" className="w-9 shrink-0 select-none pr-2 text-right tabular-nums text-secondary">{lineNumber(line)}</span>
                              <span aria-hidden="true" className={`mr-2 w-[4.5rem] shrink-0 text-[10px] font-bold uppercase tracking-wide ${row.kind === 'removed' ? 'text-red-800 dark:text-red-200' : row.kind === 'added' ? 'text-green-800 dark:text-green-200' : 'text-secondary'}`}>{row.kind === 'removed' ? '− Removed' : row.kind === 'added' ? '+ Added' : ''}</span>
                              <code className="min-w-0 whitespace-pre-wrap break-all">{row.text || ' '}</code>
                            </> : <span aria-hidden="true" className="h-6" />}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div role="list" aria-label="Unified diff with line numbers" className="lg:hidden">
              {result.rows.length === 0 ? (
                <p className="px-3 py-3 text-sm text-secondary">Both texts are empty.</p>
              ) : result.rows.map((row, index) => (
                <div key={`${index}-${row.kind}`} role="listitem" aria-label={`${rowLabel(row.kind).replace(/^[−+=]\s*/, '')}; original line ${lineNumber(row.originalLine)}, updated line ${lineNumber(row.updatedLine)}: ${row.text || 'blank line'}`} className={`flex min-h-9 items-start gap-2 border-b border-border/60 border-l-4 px-2 py-1.5 font-mono text-xs leading-6 last:border-b-0 sm:px-3 sm:text-sm ${rowTone(row.kind)} ${row.kind === 'removed' ? 'border-l-red-600 dark:border-l-red-400' : row.kind === 'added' ? 'border-l-green-700 dark:border-l-green-400' : 'border-l-transparent'}`}>
                  <span aria-hidden="true" className="w-[4.25rem] shrink-0 select-none text-right tabular-nums text-secondary">{lineNumber(row.originalLine)}:{lineNumber(row.updatedLine)}</span>
                  <span aria-hidden="true" className="w-5 shrink-0 text-center font-bold">{row.kind === 'removed' ? '−' : row.kind === 'added' ? '+' : ' '}</span>
                  <span className={`w-[4.75rem] shrink-0 text-[10px] font-bold uppercase tracking-wide ${row.kind === 'removed' ? 'text-red-800 dark:text-red-200' : row.kind === 'added' ? 'text-green-800 dark:text-green-200' : 'text-secondary'}`}>{row.kind === 'removed' ? 'Removed' : row.kind === 'added' ? 'Added' : 'Context'}</span>
                  <code className="min-w-0 whitespace-pre-wrap break-all">{row.text || ' '}</code>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
