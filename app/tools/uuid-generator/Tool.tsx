'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import type { ToolOptions } from '@/app/tools/types'
import { tool } from './definition'
import { run } from './logic'

const VERSION_OPTIONS = [
  { value: '4', label: 'UUID v4', description: 'Aleatório; não inclui o horário de criação.' },
  { value: '7', label: 'UUID v7', description: 'Ordenável por horário; inclui o timestamp atual.' },
] as const

export default function Tool() {
  const [options, setOptions] = useState<ToolOptions>(() => ({ ...tool.defaultOptions }))
  const [uuids, setUuids] = useState<string[]>([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState('')

  function updateOption(key: string, value: string) {
    setOptions(previous => ({ ...previous, [key]: value }))
    setUuids([])
    setError('')
    setCopied('')
    setStatus('Configurações alteradas. Gere novos UUIDs para aplicar as opções.')
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setStatus('')
    setCopied('')
    try {
      const generated = run('', options).split('\n')
      setUuids(generated)
      setStatus(`${generated.length} UUID${generated.length === 1 ? '' : 's'} gerado${generated.length === 1 ? '' : 's'} localmente.`)
    } catch (cause) {
      setUuids([])
      setError(cause instanceof Error ? cause.message : 'Não foi possível gerar os UUIDs.')
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      setError('')
      setStatus(label === 'all' ? 'Todos os UUIDs foram copiados.' : `UUID ${label} copiado.`)
    } catch {
      setCopied('')
      setError('O acesso à área de transferência foi bloqueado pelo navegador.')
    }
  }

  function clearResults() {
    setUuids([])
    setError('')
    setCopied('')
    setStatus('Resultados removidos desta página.')
  }

  const selectedVersion = VERSION_OPTIONS.find(option => option.value === options.version) ?? VERSION_OPTIONS[0]

  return (
    <div className="space-y-4">
      <form onSubmit={generate} className="tool-panel space-y-5 p-4 sm:p-5">
        <div>
          <h2 className="text-base font-semibold text-primary">Configurações do UUID</h2>
          <p className="mt-1 text-sm text-secondary">Escolha a versão, a quantidade e a apresentação dos identificadores.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-primary">Versão</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {VERSION_OPTIONS.map(option => (
              <label key={option.value} className="flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border border-border bg-panel p-3 text-sm text-primary">
                <input
                  type="radio"
                  name="uuid-version"
                  value={option.value}
                  checked={options.version === option.value}
                  onChange={event => updateOption('version', event.currentTarget.value)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#595be7]"
                />
                <span>
                  <span className="block font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-secondary">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="uuid-generator-count" className="mb-1.5 block text-sm font-medium text-primary">Quantidade</label>
            <input
              id="uuid-generator-count"
              type="number"
              min="1"
              max="1000"
              step="1"
              required
              value={options.count}
              onChange={event => updateOption('count', event.currentTarget.value)}
              aria-describedby="uuid-generator-count-hint"
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 text-primary focus:border-[#595be7] focus:outline-none"
            />
            <p id="uuid-generator-count-hint" className="mt-1 text-xs text-secondary">De 1 a 1000 por geração.</p>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-primary">Formato</legend>
            <div className="grid gap-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-panel px-3 text-sm text-primary">
                <input type="checkbox" checked={options.uppercase === 'true'} onChange={event => updateOption('uppercase', String(event.currentTarget.checked))} className="h-4 w-4 shrink-0 accent-[#595be7]" />
                Letras maiúsculas
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-panel px-3 text-sm text-primary">
                <input type="checkbox" checked={options.hyphens === 'true'} onChange={event => updateOption('hyphens', String(event.currentTarget.checked))} className="h-4 w-4 shrink-0 accent-[#595be7]" />
                Manter hífens (8-4-4-4-12)
              </label>
            </div>
          </fieldset>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-secondary">{selectedVersion.value === '7' ? 'UUID v7 revela o instante aproximado de criação.' : 'UUID v4 usa bits aleatórios e não contém horário.'}</p>
          <button type="submit" className="btn btn-primary min-h-11 justify-center px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Gerar UUIDs</button>
        </div>
      </form>

      <p role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} aria-atomic="true" className={`min-h-5 text-sm ${error ? 'text-red-600 dark:text-red-300' : 'text-secondary'}`}>
        {error || status || 'A geração acontece neste navegador; os UUIDs não são enviados nem salvos.'}
      </p>

      {uuids.length > 0 && (
        <section aria-labelledby="uuid-generator-results-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="uuid-generator-results-heading" className="text-base font-semibold text-primary">UUIDs gerados</h2>
              <p className="mt-1 text-xs text-secondary">{uuids.length} resultado{uuids.length === 1 ? '' : 's'} · {selectedVersion.label}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copy(uuids.join('\n'), 'all')} className="btn btn-outline min-h-10 text-sm"><i className={`fa-solid ${copied === 'all' ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied === 'all' ? 'Copiados' : 'Copiar todos'}</button>
              <button type="button" onClick={clearResults} className="btn btn-outline min-h-10 text-sm"><i className="fa-solid fa-eraser" aria-hidden="true" />Limpar</button>
            </div>
          </div>
          <ol className="grid max-h-[34rem] gap-2 overflow-y-auto">
            {uuids.map((uuid, index) => {
              const label = String(index + 1)
              return (
                <li key={`${label}-${uuid}`} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-panel p-3 sm:gap-3 sm:p-4">
                  <span aria-hidden="true" className="w-7 shrink-0 text-right text-xs text-secondary">{label}.</span>
                  <output aria-label={`UUID gerado ${label}`} className="min-w-0 flex-1 select-all break-all font-mono text-sm leading-6 text-primary">{uuid}</output>
                  <button type="button" onClick={() => void copy(uuid, label)} aria-label={`Copiar UUID ${label}`} className="btn btn-outline min-h-10 shrink-0 px-3 text-xs"><i className={`fa-solid ${copied === label ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied === label ? 'Copiado' : 'Copiar'}</button>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}
