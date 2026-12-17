'use client'

import { useMemo, useState } from 'react'
import { convertAll } from './logic'
import { tool } from './definition'

const UNITS_BY_SYSTEM = {
  decimal: ['B', 'KB', 'MB', 'GB', 'TB', 'PB'],
  binary: ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'],
} as const

type System = keyof typeof UNITS_BY_SYSTEM
type ConversionResult = { results: Array<{ unit: string; result: number }> }

function unitName(unit: string) {
  const names: Record<string, string> = {
    B: 'Bytes', KB: 'Kilobytes', MB: 'Megabytes', GB: 'Gigabytes', TB: 'Terabytes', PB: 'Petabytes',
    KiB: 'Kibibytes', MiB: 'Mebibytes', GiB: 'Gibibytes', TiB: 'Tebibytes', PiB: 'Pebibytes', EiB: 'Exbibytes',
  }
  return names[unit] ?? unit
}

function formatSize(value: number) {
  return new Intl.NumberFormat(undefined, { maximumSignificantDigits: 10 }).format(value)
}

export default function Tool() {
  const [value, setValue] = useState('1536')
  const [system, setSystem] = useState<System>('binary')
  const [from, setFrom] = useState<string>('B')

  const conversion = useMemo(() => {
    if (!value.trim()) return { result: null, error: '' }
    try {
      return {
        result: JSON.parse(convertAll(value, { from, system, precision: '12' })) as ConversionResult,
        error: '',
      }
    } catch (cause) {
      return { result: null, error: cause instanceof Error ? cause.message : 'Could not convert this size.' }
    }
  }, [value, from, system])

  function changeSystem(nextSystem: System) {
    const currentIndex = UNITS_BY_SYSTEM[system].indexOf(from as never)
    setSystem(nextSystem)
    setFrom(UNITS_BY_SYSTEM[nextSystem][Math.max(0, currentIndex)] ?? 'B')
  }

  return (
    <div className="space-y-4">
      <section className="tool-panel p-4 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.7fr)] sm:items-end">
          <div>
            <label htmlFor="file-size-value" className="mb-2 block text-sm font-semibold text-primary">File size</label>
            <div className="flex min-w-0 items-center gap-3">
              <input
                id="file-size-value"
                aria-describedby="file-size-help"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={value}
                onChange={event => setValue(event.currentTarget.value)}
                placeholder="Enter a size"
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-border bg-input px-4 py-3 text-lg text-primary placeholder:text-secondary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/20"
              />
              <label htmlFor="file-size-unit" className="sr-only">Input unit</label>
              <select
                id="file-size-unit"
                value={from}
                onChange={event => setFrom(event.currentTarget.value)}
                className="min-h-12 max-w-[8rem] rounded-xl border border-border bg-input px-3 py-3 text-sm font-medium text-primary focus:border-[#595be7] focus:outline-none focus:ring-2 focus:ring-[#595be7]/20 sm:max-w-none"
              >
                {UNITS_BY_SYSTEM[system].map(unit => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>
            <p id="file-size-help" className="mt-2 text-xs text-secondary">Enter a non-negative size. Results update as you type.</p>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-primary">Conversion standard</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['decimal', 'binary'] as const).map(option => (
                <label key={option} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${system === option ? 'border-[#595be7] bg-[#595be7]/10 text-primary' : 'border-border bg-input text-secondary hover:text-primary'}`}>
                  <input
                    type="radio"
                    name="file-size-system"
                    value={option}
                    checked={system === option}
                    onChange={() => changeSystem(option)}
                    className="accent-[#595be7]"
                  />
                  <span>{option === 'decimal' ? 'Decimal · 1000' : 'Binary · 1024'}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className="tool-panel p-4 sm:p-6" aria-labelledby="file-size-results-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="file-size-results-heading" className="text-base font-semibold text-primary">Equivalent sizes</h2>
          <p className="text-xs text-secondary">{system === 'decimal' ? 'SI decimal multiples · each step is ×1,000' : 'IEC binary multiples · each step is ×1,024'}</p>
        </div>
        {conversion.error ? (
          <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{conversion.error}</p>
        ) : conversion.result ? (
          <div aria-live="polite" aria-atomic="false" className="overflow-x-auto">
            <table className="w-full min-w-[19rem] border-collapse text-left">
              <caption className="sr-only">{system === 'decimal' ? 'Decimal' : 'Binary'} conversions for {value} {from}</caption>
              <thead>
                <tr className="border-b border-border text-xs text-secondary">
                  <th scope="col" className="pb-3 pr-3 font-medium">Unit</th>
                  <th scope="col" className="pb-3 text-right font-medium">Converted size</th>
                </tr>
              </thead>
              <tbody>
                {conversion.result.results.map(({ unit, result }) => (
                  <tr key={unit} className="border-b border-border last:border-0">
                    <th scope="row" className="py-3 pr-3 font-medium text-primary">
                      <span>{unit}</span><span className="ml-2 text-xs font-normal text-secondary">{unitName(unit)}</span>
                    </th>
                    <td className="break-all py-3 text-right font-mono text-sm tabular-nums text-primary">{formatSize(result)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-border bg-input-readonly px-4 py-6 text-center text-sm text-secondary">Enter a size to see conversions in every unit.</p>
        )}
      </section>

      <p className="px-1 text-xs leading-5 text-secondary">{tool.name} runs locally in your browser. Decimal KB/MB/GB use powers of 1,000; binary KiB/MiB/GiB use powers of 1,024. No file is uploaded or inspected.</p>
    </div>
  )
}
