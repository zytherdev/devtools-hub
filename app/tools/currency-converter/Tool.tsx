'use client'

import { FormEvent, useState } from 'react'
import { convertCurrency, fetchReferenceRate, fetchSupportedCurrencies, parseSafeNumber } from './logic'

type RateMode = 'reference' | 'manual'
type ConversionResult = {
  amount: string
  from: string
  to: string
  result: string
  rate: number
  date: string
  mode: RateMode
}

function getCurrencyPrecision(currency: string): number {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

function formatCurrency(value: number, currency: string, maximumFractionDigits = 6): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: Math.min(6, maximumFractionDigits),
    }).format(value)
  } catch {
    return `${currency} ${new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 }).format(value)}`
  }
}

export default function Tool() {
  const [amount, setAmount] = useState('100')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('EUR')
  const [mode, setMode] = useState<RateMode>('reference')
  const [manualRate, setManualRate] = useState('')
  const [precision, setPrecision] = useState('auto')
  const [result, setResult] = useState<ConversionResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [currencyOptions, setCurrencyOptions] = useState<{ code: string; name: string }[]>([])
  const [loadingCurrencies, setLoadingCurrencies] = useState(false)
  const [currencyListError, setCurrencyListError] = useState('')

  async function loadCurrencies() {
    setCurrencyListError('')
    setLoadingCurrencies(true)
    try {
      setCurrencyOptions(await fetchSupportedCurrencies())
    } catch (cause) {
      setCurrencyListError(cause instanceof Error ? cause.message : 'Could not load supported currencies.')
    } finally {
      setLoadingCurrencies(false)
    }
  }

  async function convert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setResult(null)
    setCopied(false)

    const source = from.trim().toUpperCase()
    const target = to.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(source) || !/^[A-Z]{3}$/.test(target)) {
      setError('Enter a three-letter currency code, such as USD or EUR.')
      return
    }
    if (!amount.trim() || amount.length > 100 || !Number.isFinite(Number(amount))) {
      setError('Enter a finite amount using digits and a decimal point.')
      return
    }

    setBusy(true)
    let requestTimer: number | undefined
    const controller = new AbortController()
    try {
      let rate: number
      let rateDate = ''
      const numericAmount = parseSafeNumber(amount, 'Amount')
      if (source === target) {
        rate = 1
      } else if (mode === 'reference') {
        requestTimer = window.setTimeout(() => controller.abort(), 10_000)
        const reference = await fetchReferenceRate(source, target, controller.signal)
        rate = reference.rate
        rateDate = reference.date
      } else {
        if (!manualRate.trim() || !Number.isFinite(Number(manualRate)) || Number(manualRate) <= 0) {
          throw new Error('Enter a positive custom rate (target currency per one source currency).')
        }
        rate = parseSafeNumber(manualRate, 'Custom rate')
      }

      rate = parseSafeNumber(String(rate), 'Exchange rate')
      const digits = precision === 'auto' ? getCurrencyPrecision(target) : Number(precision)
      const converted = convertCurrency(amount, String(rate), digits)
      parseSafeNumber(converted, 'Converted amount')
      setResult({ amount: String(numericAmount), from: source, to: target, result: converted, rate, date: rateDate, mode })
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') {
        setError('The reference-rate request timed out. Try again in a moment or use a custom rate.')
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not convert this amount.')
      }
    } finally {
      if (requestTimer !== undefined) window.clearTimeout(requestTimer)
      setBusy(false)
    }
  }

  function swapCurrencies() {
    setFrom(to)
    setTo(from)
    setResult(null)
    setError('')
  }

  async function copyResult() {
    if (!result) return
    const text = formatCurrency(Number(result.result), result.to, precision === 'auto' ? getCurrencyPrecision(result.to) : Number(precision))
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={convert} className="tool-panel space-y-6 p-4 sm:p-7" noValidate>
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-[.12em] text-secondary">Amount</span>
            <span className="flex items-center rounded-xl border border-border bg-input px-3 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10">
              <i className="fa-solid fa-coins mr-2 text-sm text-muted" aria-hidden="true" />
              <input value={amount} onChange={event => { setAmount(event.target.value); setResult(null) }} inputMode="decimal" autoComplete="off" className="min-w-0 w-full bg-transparent py-3 text-base font-medium tabular-nums text-primary outline-none" aria-label="Amount to convert" />
            </span>
          </label>

          <button type="button" onClick={swapCurrencies} className="mx-auto grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-secondary transition hover:bg-hover hover:text-accent md:mb-0.5" aria-label="Swap currencies"><i className="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" /></button>

          <div className="grid grid-cols-[1fr_1fr] gap-3">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[.12em] text-secondary">From</span>
              <input value={from} onChange={event => { setFrom(event.target.value.toUpperCase().slice(0, 3)); setResult(null) }} maxLength={3} list="supported-currencies" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="w-full rounded-xl border border-border bg-input px-3 py-3 text-sm font-semibold uppercase tracking-[.08em] text-primary outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" aria-label="Source currency code" />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[.12em] text-secondary">To</span>
              <input value={to} onChange={event => { setTo(event.target.value.toUpperCase().slice(0, 3)); setResult(null) }} maxLength={3} list="supported-currencies" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="w-full rounded-xl border border-border bg-input px-3 py-3 text-sm font-semibold uppercase tracking-[.08em] text-primary outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" aria-label="Target currency code" />
            </label>
          </div>
        </div>

        <datalist id="supported-currencies">
          {currencyOptions.map(currency => <option key={currency.code} value={currency.code} label={currency.name} />)}
        </datalist>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
          <button type="button" onClick={loadCurrencies} disabled={loadingCurrencies} className="font-semibold text-accent hover:underline disabled:cursor-wait disabled:opacity-60" aria-describedby="currency-list-help">
            <i className={`fa-solid ${loadingCurrencies ? 'fa-spinner fa-spin' : 'fa-magnifying-glass-dollar'} mr-1.5`} aria-hidden="true" />
            {loadingCurrencies ? 'Loading currencies…' : currencyOptions.length ? 'Refresh currency suggestions' : 'Browse supported currencies'}
          </button>
          <span id="currency-list-help" aria-live="polite">Fetches names from Frankfurter only when clicked; your amount and pair stay here. You can still enter any three-letter code.</span>
        </div>
        {currencyListError && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{currencyListError}</p>}

        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[.12em] text-secondary">Exchange rate</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${mode === 'reference' ? 'border-accent bg-badge/60' : 'border-border bg-card hover:bg-hover'}`}>
              <input type="radio" name="rate-mode" value="reference" checked={mode === 'reference'} onChange={() => { setMode('reference'); setResult(null) }} className="mt-1 accent-accent" />
              <span><span className="block text-sm font-semibold text-primary">Reference rate</span><span className="mt-1 block text-xs leading-5 text-secondary">Fetch an indicative rate from Frankfurter when you convert.</span></span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${mode === 'manual' ? 'border-accent bg-badge/60' : 'border-border bg-card hover:bg-hover'}`}>
              <input type="radio" name="rate-mode" value="manual" checked={mode === 'manual'} onChange={() => { setMode('manual'); setResult(null) }} className="mt-1 accent-accent" />
              <span><span className="block text-sm font-semibold text-primary">Custom rate</span><span className="mt-1 block text-xs leading-5 text-secondary">Use a rate you already have; this stays local.</span></span>
            </label>
          </div>
        </fieldset>

        {mode === 'manual' && <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-[.12em] text-secondary">Rate <span className="normal-case tracking-normal">(1 {from || 'XXX'} = ? {to || 'YYY'})</span></span>
            <input value={manualRate} onChange={event => { setManualRate(event.target.value); setResult(null) }} inputMode="decimal" placeholder="e.g. 0.92" className="w-full rounded-xl border border-border bg-input px-3 py-3 text-sm tabular-nums text-primary outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" aria-label="Custom conversion rate" />
          </label>
        </div>}

        {mode === 'reference' && <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-secondary">
          <i className="fa-solid fa-circle-info text-accent" aria-hidden="true" />
          <span>Only the currency pair is sent to <a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">Frankfurter</a> for a rate. Your amount stays in this browser. Reference rates are not live market quotes.</span>
        </div>}

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-xs text-secondary">
            <span>Result decimals</span>
            <select value={precision} onChange={event => { setPrecision(event.target.value); setResult(null) }} className="rounded-lg border border-border bg-input px-2.5 py-2 text-xs text-primary outline-none focus:border-accent" aria-label="Result precision">
              <option value="auto">Currency default</option>{[0, 1, 2, 3, 4, 5, 6].map(value => <option key={value} value={value}>{value} decimals</option>)}
            </select>
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary min-h-11 px-6 text-sm disabled:cursor-wait disabled:opacity-60">
            <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-arrow-right-arrow-left'}`} aria-hidden="true" />
            {busy ? (mode === 'reference' ? 'Getting reference rate…' : 'Converting…') : 'Convert'}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />{error}</p>}

      {result && <section className="tool-panel p-5 sm:p-7" aria-live="polite" aria-label="Conversion result">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.14em] text-secondary">Converted amount</p>
            <p className="mt-2 text-sm text-secondary">{formatCurrency(Number(result.amount), result.from, 6)} <i className="fa-solid fa-arrow-right mx-1.5 text-[10px] text-muted" aria-hidden="true" /> {result.to}</p>
            <p className="mt-1 text-3xl font-semibold tracking-[-.05em] text-primary sm:text-4xl">{formatCurrency(Number(result.result), result.to, precision === 'auto' ? getCurrencyPrecision(result.to) : Number(precision))}</p>
          </div>
          <button type="button" onClick={copyResult} className="btn btn-outline self-start text-sm sm:self-auto"><i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />{copied ? 'Copied' : 'Copy result'}</button>
        </div>
        <div className="mt-6 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-3">
          <div><span className="block text-secondary">Rate used</span><span className="mt-1 block font-semibold tabular-nums text-primary">1 {result.from} = {result.rate.toLocaleString(undefined, { maximumSignificantDigits: 10 })} {result.to}</span></div>
          <div><span className="block text-secondary">Source</span><span className="mt-1 block font-semibold text-primary">{result.from === result.to ? 'Same currency' : result.mode === 'reference' ? 'Frankfurter reference rate' : 'Custom rate'}</span></div>
          <div><span className="block text-secondary">Rate date</span><span className="mt-1 block font-semibold text-primary">{result.date || 'Not applicable'}</span></div>
        </div>
        {result.mode === 'reference' && result.from !== result.to && <p className="mt-4 text-[11px] leading-5 text-secondary">Indicative reference data sourced from central banks and other institutions. Rates may lag market movements and can be revised. Not for trading, tax, or accounting decisions.</p>}
      </section>}
    </div>
  )
}
