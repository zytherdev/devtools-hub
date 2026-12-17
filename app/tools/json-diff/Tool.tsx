'use client'

import { useState, type KeyboardEvent } from 'react'
import { run } from './logic'

type Operation =
  | { op: 'add'; path: string; value: unknown }
  | { op: 'remove'; path: string; value: unknown }
  | { op: 'replace'; path: string; before: unknown; after: unknown }

type Kind = Operation['op']

const exampleBefore = `{
  "name": "Ada",
  "role": "engineer",
  "skills": ["math", "poetry"],
  "office": { "city": "London", "floor": 2 }
}`
const exampleAfter = `{
  "name": "Ada Lovelace",
  "active": true,
  "skills": ["math", "computing"],
  "office": { "city": "London", "room": "B4" }
}`

const kindLabels: Record<Kind, string> = { add: 'Added', remove: 'Removed', replace: 'Changed' }
const kindStyles: Record<Kind, string> = {
  add: 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30',
  remove: 'border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30',
  replace: 'border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30',
}

function formatValue(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

function parseEditor(text: string, label: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`The ${label} JSON is invalid. Check the syntax and try again.`)
  }
}

export default function Tool() {
  const [before, setBefore] = useState(exampleBefore)
  const [after, setAfter] = useState(exampleAfter)
  const [operations, setOperations] = useState<Operation[] | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  function compare() {
    setError('')
    setStatus('')
    try {
      const result = JSON.parse(run(JSON.stringify({ before: parseEditor(before, 'before'), after: parseEditor(after, 'after') }))) as Operation[]
      setOperations(result)
      setStatus(result.length === 0 ? 'The JSON documents are identical.' : `${result.length} difference${result.length === 1 ? '' : 's'} found.`)
    } catch (cause) {
      setOperations(null)
      const message = cause instanceof Error ? cause.message : 'Could not compare these JSON values.'
      setError(message)
    }
  }

  async function copy(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value)
      setStatus(successMessage)
    } catch {
      setError('Clipboard access was blocked by this browser.')
    }
  }

  function handleEditorKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      compare()
    }
  }

  const counts = operations?.reduce((total, item) => {
    total[item.op] += 1
    return total
  }, { add: 0, remove: 0, replace: 0 })

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5" aria-label="JSON documents to compare">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="json-diff-before" className="mb-2 block text-sm font-semibold text-primary">Before JSON</label>
            <textarea id="json-diff-before" value={before} onChange={event => { setBefore(event.target.value); setOperations(null); setError(''); setStatus('') }} onKeyDown={handleEditorKey} spellCheck={false} aria-describedby="json-diff-shortcut" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent" />
          </div>
          <div>
            <label htmlFor="json-diff-after" className="mb-2 block text-sm font-semibold text-primary">After JSON</label>
            <textarea id="json-diff-after" value={after} onChange={event => { setAfter(event.target.value); setOperations(null); setError(''); setStatus('') }} onKeyDown={handleEditorKey} spellCheck={false} aria-describedby="json-diff-shortcut" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={compare} className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-code-compare" aria-hidden="true" />Compare JSON</button>
          <button type="button" onClick={() => { setBefore(exampleBefore); setAfter(exampleAfter); setOperations(null); setError(''); setStatus('Example loaded.') }} className="btn btn-outline min-h-11 px-4 text-sm">Load example</button>
          <span id="json-diff-shortcut" className="text-xs text-secondary">Ctrl/⌘ + Enter to compare</span>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="json-diff-results-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="json-diff-results-title" className="text-base font-semibold text-primary">Differences by path</h2>
            <p className="mt-1 text-sm text-secondary">Paths use JSON Pointer (RFC 6901); operations are add, remove, and replace.</p>
          </div>
          <button type="button" onClick={() => operations && void copy(JSON.stringify(operations, null, 2), 'JSON operations copied.')} disabled={operations === null} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copy operations</button>
        </div>

        {operations === null ? <div className="rounded-xl border border-dashed border-border bg-input-readonly px-4 py-8 text-center text-sm text-secondary">Edit the documents and select <strong className="font-semibold text-primary">Compare JSON</strong> to review each change.</div> : operations.length === 0 ? <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-8 text-center text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"><i className="fa-solid fa-check mr-2" aria-hidden="true" />No differences: the JSON values are identical.</div> : <>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Difference summary">
            {counts && (['add', 'remove', 'replace'] as const).filter(kind => counts[kind] > 0).map(kind => <span key={kind} className={`rounded-full border px-3 py-1 text-xs font-semibold text-primary ${kindStyles[kind]}`}>{kindLabels[kind]}: {counts[kind]}</span>)}
          </div>
          <ol className="space-y-3" aria-label={`${operations.length} difference operations`}>
            {operations.map((operation, index) => {
              const pointerText = operation.path || ''
              return <li key={`${operation.op}:${operation.path}:${index}`} className={`min-w-0 rounded-xl border p-4 ${kindStyles[operation.op]}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-current/20 bg-card/70 px-2 py-1 text-xs font-bold text-primary">{kindLabels[operation.op]}</span>
                  <code className="min-w-0 flex-1 break-all rounded-md bg-card/70 px-2 py-1 font-mono text-sm text-primary" aria-label={`JSON Pointer path: ${pointerText || 'root'}`}>{pointerText || '(root)'}</code>
                  <button type="button" onClick={() => void copy(pointerText, 'JSON Pointer path copied.')} aria-label={`Copy path ${pointerText || 'root'}`} className="btn btn-outline min-h-9 px-3 text-xs"><i className="fa-solid fa-link" aria-hidden="true" />Copy path</button>
                </div>
                <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
                  <ValuePanel label="Before" value={operation.op === 'add' ? undefined : operation.op === 'remove' ? operation.value : operation.before} absent={operation.op === 'add'} />
                  <ValuePanel label="After" value={operation.op === 'remove' ? undefined : operation.op === 'add' ? operation.value : operation.after} absent={operation.op === 'remove'} />
                </div>
                <div className="mt-3 flex justify-end">
                  <button type="button" onClick={() => void copy(JSON.stringify(operation, null, 2), 'Operation copied as JSON.')} className="btn btn-outline min-h-9 px-3 text-xs"><i className="fa-solid fa-copy" aria-hidden="true" />Copy operation</button>
                </div>
              </li>
            })}
          </ol>
        </>}
        <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-secondary">{status}</p>
      </section>
    </div>
  )
}

function ValuePanel({ label, value, absent = false }: { label: string; value: unknown; absent?: boolean }) {
  return <div className="min-w-0">
    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-secondary">{label}</h3>
    {absent ? <p className="rounded-lg border border-border bg-input-readonly px-3 py-2 font-mono text-sm text-secondary">—</p> : <pre className="max-h-60 min-w-0 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs leading-5 text-primary">{formatValue(value)}</pre>}
  </div>
}
