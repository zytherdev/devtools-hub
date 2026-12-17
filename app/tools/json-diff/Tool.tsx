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

const kindLabels: Record<Kind, string> = { add: 'Adição', remove: 'Remoção', replace: 'Substituição' }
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
    throw new Error(`O JSON ${label} está inválido. Revise a sintaxe e tente novamente.`)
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
      const result = JSON.parse(run(JSON.stringify({ before: parseEditor(before, 'anterior'), after: parseEditor(after, 'novo') }))) as Operation[]
      setOperations(result)
      setStatus(result.length === 0 ? 'Os documentos JSON são iguais.' : `${result.length} ${result.length === 1 ? 'diferença encontrada' : 'diferenças encontradas'}.`)
    } catch (cause) {
      setOperations(null)
      const message = cause instanceof Error ? cause.message : 'Não foi possível comparar estes valores JSON.'
      setError(message)
    }
  }

  async function copy(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value)
      setStatus(successMessage)
    } catch {
      setError('O navegador bloqueou o acesso à área de transferência.')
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
      <section className="tool-panel p-4 sm:p-5" aria-label="Documentos JSON para comparar">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="json-diff-before" className="mb-2 block text-sm font-semibold text-primary">JSON anterior</label>
            <textarea id="json-diff-before" value={before} onChange={event => { setBefore(event.target.value); setOperations(null); setError(''); setStatus('') }} onKeyDown={handleEditorKey} spellCheck={false} aria-describedby="json-diff-shortcut" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]" />
          </div>
          <div>
            <label htmlFor="json-diff-after" className="mb-2 block text-sm font-semibold text-primary">JSON novo</label>
            <textarea id="json-diff-after" value={after} onChange={event => { setAfter(event.target.value); setOperations(null); setError(''); setStatus('') }} onKeyDown={handleEditorKey} spellCheck={false} aria-describedby="json-diff-shortcut" className="min-h-64 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595be7]" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={compare} className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-code-compare" aria-hidden="true" />Comparar JSON</button>
          <button type="button" onClick={() => { setBefore(exampleBefore); setAfter(exampleAfter); setOperations(null); setError(''); setStatus('Exemplo carregado.') }} className="btn btn-outline min-h-11 px-4 text-sm">Carregar exemplo</button>
          <span id="json-diff-shortcut" className="text-xs text-secondary">Ctrl/⌘ + Enter para comparar</span>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="json-diff-results-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="json-diff-results-title" className="text-base font-semibold text-primary">Diferenças por caminho</h2>
            <p className="mt-1 text-sm text-secondary">Caminhos no formato JSON Pointer (RFC 6901); operações add, remove e replace.</p>
          </div>
          <button type="button" onClick={() => operations && void copy(JSON.stringify(operations, null, 2), 'Operações JSON copiadas.')} disabled={operations === null} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-copy" aria-hidden="true" />Copiar operações</button>
        </div>

        {operations === null ? <div className="rounded-xl border border-dashed border-border bg-input-readonly px-4 py-8 text-center text-sm text-secondary">Edite os documentos e selecione <strong className="font-semibold text-primary">Comparar JSON</strong> para ver cada alteração.</div> : operations.length === 0 ? <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-8 text-center text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"><i className="fa-solid fa-check mr-2" aria-hidden="true" />Nenhuma diferença: os valores JSON são iguais.</div> : <>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Resumo das diferenças">
            {counts && (['add', 'remove', 'replace'] as const).filter(kind => counts[kind] > 0).map(kind => <span key={kind} className={`rounded-full border px-3 py-1 text-xs font-semibold text-primary ${kindStyles[kind]}`}>{kindLabels[kind]}: {counts[kind]}</span>)}
          </div>
          <ol className="space-y-3" aria-label={`${operations.length} operações de diferença`}>
            {operations.map((operation, index) => {
              const pointerText = operation.path || ''
              return <li key={`${operation.op}:${operation.path}:${index}`} className={`min-w-0 rounded-xl border p-4 ${kindStyles[operation.op]}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-current/20 bg-card/70 px-2 py-1 text-xs font-bold text-primary">{kindLabels[operation.op]}</span>
                  <code className="min-w-0 flex-1 break-all rounded-md bg-card/70 px-2 py-1 font-mono text-sm text-primary" aria-label={`Caminho JSON Pointer: ${pointerText || 'raiz'}`}>{pointerText || '(raiz)'}</code>
                  <button type="button" onClick={() => void copy(pointerText, 'Caminho JSON Pointer copiado.')} aria-label={`Copiar caminho ${pointerText || 'raiz'}`} className="btn btn-outline min-h-9 px-3 text-xs"><i className="fa-solid fa-link" aria-hidden="true" />Copiar caminho</button>
                </div>
                <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
                  <ValuePanel label="Anterior" value={operation.op === 'add' ? undefined : operation.op === 'remove' ? operation.value : operation.before} absent={operation.op === 'add'} />
                  <ValuePanel label="Novo" value={operation.op === 'remove' ? undefined : operation.op === 'add' ? operation.value : operation.after} absent={operation.op === 'remove'} />
                </div>
                <div className="mt-3 flex justify-end">
                  <button type="button" onClick={() => void copy(JSON.stringify(operation, null, 2), 'Operação copiada como JSON.')} className="btn btn-outline min-h-9 px-3 text-xs"><i className="fa-solid fa-copy" aria-hidden="true" />Copiar operação</button>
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
