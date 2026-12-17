'use client'

import { useState } from 'react'
import { run } from './logic'
import { tool } from './definition'

type Mode = 'infer' | 'validate'
const exampleSchema = JSON.stringify({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  required: ['name', 'active'],
  properties: {
    name: { type: 'string', minLength: 1 },
    active: { type: 'boolean' },
  },
  additionalProperties: false,
}, null, 2)

export default function Tool() {
  const [mode, setMode] = useState<Mode>('infer')
  const [input, setInput] = useState(tool.exampleInput)
  const [schemaText, setSchemaText] = useState(exampleSchema)
  const [draft, setDraft] = useState('2020-12')
  const [required, setRequired] = useState('observed')
  const [additionalProperties, setAdditionalProperties] = useState('true')
  const [inferEnums, setInferEnums] = useState(false)
  const [title, setTitle] = useState('')
  const [indent, setIndent] = useState('2')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function process() {
    setError('')
    setCopied(false)
    try {
      const options: Record<string, string> = mode === 'validate'
        ? { mode, schema: schemaText, draft }
        : { mode, draft, required, additionalProperties, inferEnums: String(inferEnums), title, indent }
      setOutput(run(input, options))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not process this JSON.')
    }
  }

  async function copy() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function download() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'application/json;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = mode === 'validate' ? 'validation-result.json' : 'schema.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-primary">Choose a task</h2>
            <p className="mt-1 text-xs text-secondary">Generate a schema from sample JSON or validate data against one.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-panel p-1" role="group" aria-label="JSON Schema task">
            <button type="button" onClick={() => { setMode('infer'); setOutput(''); setError('') }} aria-pressed={mode === 'infer'} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${mode === 'infer' ? 'bg-card text-primary shadow-sm' : 'text-secondary hover:text-primary'}`}>Generate</button>
            <button type="button" onClick={() => { setMode('validate'); setOutput(''); setError('') }} aria-pressed={mode === 'validate'} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${mode === 'validate' ? 'bg-card text-primary shadow-sm' : 'text-secondary hover:text-primary'}`}>Validate</button>
          </div>
        </div>
      </section>

      <div className={`grid gap-4 ${mode === 'validate' ? 'xl:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="json-schema-data" className="text-sm font-semibold text-primary">{mode === 'validate' ? 'JSON data' : 'Sample JSON'}</label>
            <button type="button" onClick={() => { setInput(tool.exampleInput); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea id="json-schema-data" value={input} onChange={event => { setInput(event.target.value); setOutput('') }} spellCheck={false} className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary outline-none focus:border-accent" aria-label={mode === 'validate' ? 'JSON data to validate' : 'JSON sample for schema generation'} />
          <p className="mt-2 text-[11px] text-secondary">Up to 1 MB · JSON only</p>
        </section>

        {mode === 'validate' && <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="json-schema-definition" className="text-sm font-semibold text-primary">JSON Schema</label>
            <button type="button" onClick={() => { setSchemaText(exampleSchema); setOutput(''); setError('') }} className="text-xs font-medium text-secondary hover:text-primary">Load example</button>
          </div>
          <textarea id="json-schema-definition" value={schemaText} onChange={event => { setSchemaText(event.target.value); setOutput('') }} spellCheck={false} className="min-h-72 w-full resize-y rounded-xl border border-border bg-input p-4 font-mono text-sm leading-6 text-primary outline-none focus:border-accent" aria-label="JSON Schema to validate against" />
          <p className="mt-2 text-[11px] text-secondary">Draft 7 and 2020-12 · standard formats included</p>
        </section>}

        <section className="tool-panel p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label htmlFor="json-schema-output" className="text-sm font-semibold text-primary">{mode === 'validate' ? 'Validation result' : 'Generated schema'}</label>
            <span className="text-xs text-secondary">{output ? `${output.length.toLocaleString()} chars` : 'Ready'}</span>
          </div>
          <textarea id="json-schema-output" value={output} readOnly spellCheck={false} placeholder="Your result will appear here…" className="min-h-72 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copy} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!output} className="btn btn-outline text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Download</button>
          </div>
        </section>
      </div>

      {mode === 'infer' && <details className="tool-panel p-4">
        <summary className="cursor-pointer text-sm font-medium text-primary">Generation options</summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs text-secondary">Schema draft<select value={draft} onChange={event => setDraft(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary"><option value="2020-12">2020-12</option><option value="draft-07">Draft 7</option></select></label>
          <label className="text-xs text-secondary">Object properties<select value={required} onChange={event => setRequired(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary"><option value="observed">Observed keys required</option><option value="none">No required keys</option></select></label>
          <label className="text-xs text-secondary">Additional properties<select value={additionalProperties} onChange={event => setAdditionalProperties(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary"><option value="true">Allowed</option><option value="false">Disallowed</option></select></label>
          <label className="flex items-start gap-2 rounded-lg border border-border bg-input px-3 py-2.5 text-xs text-secondary"><input type="checkbox" checked={inferEnums} onChange={event => setInferEnums(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-primary focus:ring-accent" /><span><span className="block font-medium text-primary">Infer enums from arrays</span><span className="mt-0.5 block">Constrain primitive lists to their observed values.</span></span></label>
          <label className="text-xs text-secondary">Title<input value={title} onChange={event => setTitle(event.target.value)} maxLength={256} placeholder="Optional schema title" className="mt-1.5 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary" /></label>
          <label className="text-xs text-secondary">Indentation<select value={indent} onChange={event => setIndent(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(value => <option value={value} key={value}>{value} spaces</option>)}</select></label>
        </div>
      </details>}

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-secondary">Runs locally in your browser. External <code>$ref</code> schemas are never downloaded; use schemas you trust.</p>
        <button type="button" onClick={process} className="btn btn-primary min-h-11 px-6 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />{mode === 'validate' ? 'Validate JSON' : 'Generate schema'}</button>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}
    </div>
  )
}
