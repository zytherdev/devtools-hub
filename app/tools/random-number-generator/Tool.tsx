'use client'

import { useState, type FormEvent } from 'react'
import { runTool } from '@/app/lib/tools/toolEngine'

const SLUG = 'random-number-generator'

export default function Tool() {
  const [min, setMin] = useState('1')
  const [max, setMax] = useState('100')
  const [count, setCount] = useState('10')
  const [unique, setUnique] = useState(false)
  const [sort, setSort] = useState('none')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setOutput('')
    setCopied(false)
    setBusy(true)
    try {
      const result = await runTool(SLUG, '', { min, max, count, unique: String(unique), sort })
      setOutput(result)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível gerar os números.')
    } finally {
      setBusy(false)
    }
  }

  async function copyResult() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('O navegador não permitiu copiar para a área de transferência.')
    }
  }

  function downloadResult() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${SLUG}.txt`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function clearForm() {
    setMin('1')
    setMax('100')
    setCount('10')
    setUnique(false)
    setSort('none')
    setOutput('')
    setError('')
    setCopied(false)
  }

  const resultCount = output ? output.split('\n').length : 0

  return (
    <div className="space-y-4">
      <form onSubmit={generate} className="tool-panel p-4 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-primary">Defina os números</h2>
          <p className="mt-1 text-sm leading-5 text-secondary">Os limites são inclusivos. Use inteiros seguros do JavaScript; gere de 1 a 1.000 resultados por vez.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="random-min" className="mb-1.5 block text-sm font-medium text-primary">Mínimo (incluído)</label>
            <input id="random-min" type="text" inputMode="decimal" autoComplete="off" value={min} onChange={event => setMin(event.target.value)} aria-describedby="random-range-help" className="w-full rounded-lg border border-border bg-input px-3 py-2.5 font-mono text-sm text-primary focus:border-[#595be7] focus:outline-none" />
          </div>
          <div>
            <label htmlFor="random-max" className="mb-1.5 block text-sm font-medium text-primary">Máximo (incluído)</label>
            <input id="random-max" type="text" inputMode="decimal" autoComplete="off" value={max} onChange={event => setMax(event.target.value)} aria-describedby="random-range-help" className="w-full rounded-lg border border-border bg-input px-3 py-2.5 font-mono text-sm text-primary focus:border-[#595be7] focus:outline-none" />
          </div>
          <div>
            <label htmlFor="random-count" className="mb-1.5 block text-sm font-medium text-primary">Quantidade</label>
            <input id="random-count" type="text" inputMode="numeric" autoComplete="off" value={count} onChange={event => setCount(event.target.value)} aria-describedby="random-count-help" className="w-full rounded-lg border border-border bg-input px-3 py-2.5 font-mono text-sm text-primary focus:border-[#595be7] focus:outline-none" />
          </div>
          <div>
            <label htmlFor="random-sort" className="mb-1.5 block text-sm font-medium text-primary">Ordem dos resultados</label>
            <select id="random-sort" value={sort} onChange={event => setSort(event.target.value)} className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-primary focus:border-[#595be7] focus:outline-none">
              <option value="none">Ordem gerada</option>
              <option value="ascending">Crescente</option>
              <option value="descending">Decrescente</option>
            </select>
          </div>
        </div>
        <p id="random-range-help" className="mt-2 text-xs text-secondary">Aceita valores negativos. Mínimo e máximo precisam ser inteiros seguros.</p>
        <p id="random-count-help" className="sr-only">Informe um inteiro entre 1 e 1000.</p>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-input-readonly p-3">
          <input type="checkbox" checked={unique} onChange={event => setUnique(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#595be7]" />
          <span>
            <span className="block text-sm font-medium text-primary">Não repetir resultados</span>
            <span className="mt-0.5 block text-xs leading-5 text-secondary">A quantidade não pode ser maior que o número de valores disponíveis na faixa.</span>
          </span>
        </label>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={busy} className="btn btn-primary min-h-11 px-5 text-sm disabled:cursor-wait disabled:opacity-60">
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-dice'}`} aria-hidden="true" />
            {busy ? 'Gerando…' : 'Gerar números'}
          </button>
          <button type="button" onClick={clearForm} disabled={busy} className="btn btn-outline min-h-11 px-4 text-sm disabled:opacity-50">Restaurar padrão</button>
          <span className="text-xs text-secondary">Executado no navegador; sem envio de dados.</span>
        </div>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      <section className="tool-panel p-4 sm:p-6" aria-labelledby="random-output-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="random-output-heading" className="text-base font-semibold text-primary">Resultados</h2>
          <span role="status" aria-live="polite" className="text-xs text-secondary">{busy ? 'Gerando…' : resultCount ? `${resultCount.toLocaleString()} ${resultCount === 1 ? 'número' : 'números'}` : 'Aguardando geração'}</span>
        </div>
        <textarea aria-label="Números gerados, um por linha" value={output} readOnly spellCheck={false} placeholder="Os números gerados aparecerão aqui, um por linha." className="min-h-56 w-full resize-y rounded-xl border border-border bg-input-readonly p-4 font-mono text-sm leading-6 text-primary placeholder:text-secondary focus:outline-none" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={copyResult} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copiado' : 'Copiar'}</button>
          <button type="button" onClick={downloadResult} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40"><i className="fa-solid fa-download" aria-hidden="true" />Baixar .txt</button>
        </div>
        <p className="mt-3 text-xs leading-5 text-secondary">Usa Web Crypto com amostragem sem viés. Se o navegador não oferecer Web Crypto, a geração falha sem recorrer a um gerador inseguro. Não use estes resultados como chaves criptográficas ou segredos de protocolo.</p>
      </section>
    </div>
  )
}
