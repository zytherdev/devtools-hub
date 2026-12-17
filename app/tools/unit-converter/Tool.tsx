'use client'

import { useMemo, useState } from 'react'
import { tool } from './definition'
import { convertAll, UNIT_GROUPS, type ConversionAllResult, type UnitDimension } from './logic'

function formatValue(value: number, precision: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: precision }).format(value)
}

export default function Tool() {
  const [dimension, setDimension] = useState<UnitDimension>('length')
  const [value, setValue] = useState('1500')
  const [from, setFrom] = useState('m')
  const [to, setTo] = useState('km')
  const [precision, setPrecision] = useState('4')
  const [copyStatus, setCopyStatus] = useState('')

  const group = UNIT_GROUPS[dimension]
  const conversion = useMemo(() => {
    if (!value.trim()) return { result: null, error: '' }
    try {
      return { result: JSON.parse(convertAll(value, { from, precision })) as ConversionAllResult, error: '' }
    } catch (cause) {
      return { result: null, error: cause instanceof Error ? cause.message : 'Could not convert this value.' }
    }
  }, [value, from, precision])

  const selectedResult = conversion.result?.results.find(item => item.unit === to)

  function changeDimension(next: UnitDimension) {
    const nextUnits = UNIT_GROUPS[next].units
    setDimension(next)
    setFrom(nextUnits[0].value)
    setTo((nextUnits[1] ?? nextUnits[0]).value)
    setCopyStatus('')
  }

  async function copyResult() {
    if (!selectedResult) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(`${formatValue(selectedResult.result, Number(precision))} ${to}`)
      setCopyStatus('Result copied.')
    } catch {
      setCopyStatus('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-6" aria-labelledby="unit-converter-heading">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="unit-converter-heading" className="text-base font-semibold text-primary">Convert a measurement</h2>
            <p className="mt-1 text-sm text-secondary">Choose a measurement type and its units. Results update as you change them.</p>
          </div>
          <label className="w-full sm:w-56">
            <span className="mb-1.5 block text-sm font-medium text-primary">Measurement type</span>
            <select
              id="unit-converter-category"
              value={dimension}
              onChange={event => changeDimension(event.currentTarget.value as UnitDimension)}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7]"
            >
              {Object.entries(UNIT_GROUPS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)] sm:items-end">
          <div>
            <label htmlFor="unit-converter-value" className="mb-1.5 block text-sm font-medium text-primary">Value</label>
            <input
              id="unit-converter-value"
              type="number"
              step="any"
              inputMode="decimal"
              value={value}
              onChange={event => { setValue(event.currentTarget.value); setCopyStatus('') }}
              aria-describedby="unit-converter-help"
              aria-invalid={Boolean(conversion.error) || undefined}
              className="min-h-12 w-full rounded-lg border border-border bg-input px-4 py-3 text-lg tabular-nums text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-[#595be7]"
            />
            <p id="unit-converter-help" className="mt-1.5 text-xs text-secondary">Enter a decimal or scientific-notation number.</p>
          </div>
          <label>
            <span className="mb-1.5 block text-sm font-medium text-primary">Decimal places</span>
            <select
              value={precision}
              onChange={event => { setPrecision(event.currentTarget.value); setCopyStatus('') }}
              className="min-h-12 w-full rounded-lg border border-border bg-input px-3 py-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7]"
            >
              {Array.from({ length: 13 }, (_, digits) => <option key={digits} value={digits}>{digits} {digits === 1 ? 'place' : 'places'}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] items-end gap-2 sm:gap-3">
          <label className="min-w-0">
            <span className="mb-1.5 block text-sm font-medium text-primary">From</span>
            <select
              id="unit-converter-from"
              value={from}
              onChange={event => { setFrom(event.currentTarget.value); setCopyStatus('') }}
              className="min-h-12 w-full min-w-0 rounded-lg border border-border bg-input px-2 py-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7] sm:px-3"
            >
              {group.units.map(unit => <option key={unit.value} value={unit.value}>{unit.label} ({unit.value})</option>)}
            </select>
          </label>
          <button
            type="button"
            onClick={() => { setFrom(to); setTo(from); setCopyStatus('') }}
            aria-label="Swap input and output units"
            title="Swap input and output units"
            className="mb-0.5 flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-input text-primary transition hover:bg-hover focus:outline-none focus:ring-2 focus:ring-[#595be7]"
          >
            <i className="fa-solid fa-right-left" aria-hidden="true" />
          </button>
          <label className="min-w-0">
            <span className="mb-1.5 block text-sm font-medium text-primary">To</span>
            <select
              id="unit-converter-to"
              value={to}
              onChange={event => { setTo(event.currentTarget.value); setCopyStatus('') }}
              className="min-h-12 w-full min-w-0 rounded-lg border border-border bg-input px-2 py-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-[#595be7] sm:px-3"
            >
              {group.units.map(unit => <option key={unit.value} value={unit.value}>{unit.label} ({unit.value})</option>)}
            </select>
          </label>
        </div>

        {conversion.error && <p role="alert" className="mt-4 rounded-lg border border-red-300/50 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{conversion.error}</p>}
      </section>

      <section className="tool-panel p-4 sm:p-6" aria-labelledby="unit-converter-result-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="unit-converter-result-heading" className="text-base font-semibold text-primary">Converted value</h2>
            <p className="mt-1 text-sm text-secondary">{value.trim() ? `${value} ${from} in ${group.label.toLowerCase()}` : 'Enter a value to see the conversion.'}</p>
          </div>
          <button
            type="button"
            onClick={() => void copyResult()}
            disabled={!selectedResult}
            className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <i className="fa-solid fa-copy" aria-hidden="true" /> Copy result
          </button>
        </div>
        {selectedResult ? (
          <div className="mt-4 rounded-xl border border-border bg-input-readonly p-4 sm:p-5" aria-live="polite" aria-atomic="true">
            <p className="break-all text-2xl font-semibold tabular-nums text-primary sm:text-3xl">
              {formatValue(selectedResult.result, Number(precision))}<span className="ml-2 text-lg font-medium text-secondary">{to}</span>
            </p>
            <p className="mt-2 text-sm text-secondary">{value} {from} = {formatValue(selectedResult.result, Number(precision))} {to}</p>
          </div>
        ) : !conversion.error && (
          <p className="mt-4 rounded-xl border border-border bg-input-readonly px-4 py-6 text-center text-sm text-secondary">Enter a value to see its converted result.</p>
        )}
        <p className="mt-2 min-h-5 text-xs text-secondary" role="status" aria-live="polite">{copyStatus}</p>
      </section>

      <section className="tool-panel p-4 sm:p-6" aria-labelledby="unit-converter-equivalents-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="unit-converter-equivalents-heading" className="text-base font-semibold text-primary">Equivalent {group.label.toLowerCase()} units</h2>
          <p className="text-xs text-secondary">Rounded to {precision} decimal places</p>
        </div>
        {conversion.error ? (
          <p className="text-sm text-secondary">Fix the value above to view equivalent units.</p>
        ) : conversion.result ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] border-collapse text-left">
              <caption className="sr-only">Equivalent {group.label.toLowerCase()} values for {value} {from}</caption>
              <thead>
                <tr className="border-b border-border text-xs text-secondary">
                  <th scope="col" className="pb-3 pr-3 font-medium">Unit</th>
                  <th scope="col" className="pb-3 text-right font-medium">Equivalent value</th>
                </tr>
              </thead>
              <tbody>
                {conversion.result.results.filter(item => item.unit !== from).map(item => {
                  const unit = group.units.find(option => option.value === item.unit)
                  const isSelected = item.unit === to
                  return (
                    <tr key={item.unit} className={`border-b border-border last:border-0 ${isSelected ? 'bg-[#595be7]/5' : ''}`}>
                      <th scope="row" className="py-3 pr-3 font-medium text-primary">
                        {unit?.label}<span className="ml-2 text-xs font-normal text-secondary">({item.unit})</span>
                        {isSelected && <span className="sr-only">, selected destination</span>}
                      </th>
                      <td className="break-all py-3 text-right font-mono text-sm tabular-nums text-primary">{formatValue(item.result, Number(precision))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-border bg-input-readonly px-4 py-6 text-center text-sm text-secondary">Enter a value to see equivalent units.</p>
        )}
      </section>

      <p className="px-1 text-xs leading-5 text-secondary">{tool.name} runs locally in your browser. Conversion factors are applied before rounding the final result; temperature conversions use their absolute-zero reference.</p>
    </div>
  )
}
