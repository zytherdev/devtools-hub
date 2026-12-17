'use client'

import { useMemo, useState } from 'react'
import { ToolPanel } from '@/app/components/ToolPanel'
import { composeMode, run } from './logic'

type PermissionClass = 'owner' | 'group' | 'others'
type SpecialPermission = 'setuid' | 'setgid' | 'sticky'

interface ModeResult {
  octal: string
  symbolic: string
  owner: number
  group: number
  others: number
}

const permissionBits = [
  { bit: 4, name: 'Read', value: 'r' },
  { bit: 2, name: 'Write', value: 'w' },
  { bit: 1, name: 'Execute', value: 'x' },
]
const presets = [
  { label: '0644 · File', value: '0644' },
  { label: '0755 · Program', value: '0755' },
  { label: '0700 · Private', value: '0700' },
  { label: '1777 · Shared directory', value: '1777' },
]
const focusClass = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus'

export default function Tool() {
  const [mode, setMode] = useState('0755')
  const [copyMessage, setCopyMessage] = useState('')
  const result = useMemo<ModeResult | null>(() => {
    try {
      return JSON.parse(run(mode)) as ModeResult
    } catch {
      return null
    }
  }, [mode])

  const updateGroup = (groupName: PermissionClass, bit: number, enabled: boolean) => {
    if (!result) return
    const groups = { owner: result.owner, group: result.group, others: result.others }
    groups[groupName] = enabled ? groups[groupName] | bit : groups[groupName] & ~bit
    const specialDigit = Number(result.octal[0])
    setMode(composeMode(groups.owner, groups.group, groups.others, {
      setuid: Boolean(specialDigit & 4),
      setgid: Boolean(specialDigit & 2),
      sticky: Boolean(specialDigit & 1),
    }))
    setCopyMessage('')
  }

  const updateSpecial = (key: SpecialPermission, enabled: boolean) => {
    if (!result) return
    const specialDigit = Number(result.octal[0])
    const special = {
      setuid: Boolean(specialDigit & 4),
      setgid: Boolean(specialDigit & 2),
      sticky: Boolean(specialDigit & 1),
    }
    special[key] = enabled
    setMode(composeMode(result.owner, result.group, result.others, special))
    setCopyMessage('')
  }

  const copyCommand = async () => {
    if (!result) return
    const command = `chmod ${result.octal} -- /path/to/file`
    try {
      await navigator.clipboard.writeText(command)
      setCopyMessage('Command template copied.')
    } catch {
      setCopyMessage('Clipboard access is unavailable. Select and copy the command above.')
    }
  }

  const groupValues: Record<PermissionClass, number> = {
    owner: result?.owner ?? 0,
    group: result?.group ?? 0,
    others: result?.others ?? 0,
  }
  const specialDigit = result ? Number(result.octal[0]) : 0

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <ToolPanel>
        <div className="space-y-5">
          <section aria-labelledby="chmod-presets-title">
            <h2 id="chmod-presets-title" className="mb-2 font-medium text-primary">Common presets</h2>
            <div className="grid grid-cols-2 gap-2">
              {presets.map(preset => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => { setMode(preset.value); setCopyMessage('') }}
                  aria-pressed={mode === preset.value}
                  className={`min-h-11 rounded-lg border px-2 py-2 text-sm transition hover:bg-hover ${focusClass} ${mode === preset.value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-input text-secondary'}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          <div>
            <label htmlFor="chmod-octal-mode" className="mb-1.5 block text-sm font-medium text-primary">Octal mode</label>
            <input
              id="chmod-octal-mode"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={mode}
              onChange={event => { setMode(event.target.value); setCopyMessage('') }}
              aria-describedby="chmod-mode-help"
              aria-invalid={!result}
              placeholder="0755"
              className={`min-h-12 w-full rounded-lg border border-border bg-input px-3 font-mono text-lg text-primary ${focusClass}`}
            />
            <p id="chmod-mode-help" className="mt-1 text-xs text-secondary">Enter 3 or 4 octal digits (0–7). Three-digit modes are displayed with a leading zero.</p>
            {!result && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-300">Enter exactly 3 or 4 octal digits from 0 to 7.</p>}
          </div>

          <fieldset disabled={!result} className="space-y-3">
            <legend className="mb-2 font-medium text-primary">Permissions by class</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([
                ['owner', 'Owner'],
                ['group', 'Group'],
                ['others', 'Others'],
              ] as const).map(([key, label]) => (
                <fieldset key={key} className="min-w-0 rounded-lg border border-border bg-input/40 p-3">
                  <legend className="px-1 text-sm font-medium text-primary">{label}</legend>
                  <div className="space-y-2">
                    {permissionBits.map(permission => (
                      <label key={permission.bit} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-secondary">
                        <input
                          type="checkbox"
                          checked={Boolean(groupValues[key] & permission.bit)}
                          onChange={event => updateGroup(key, permission.bit, event.target.checked)}
                          className="h-4 w-4 rounded border-border accent-primary focus-visible:ring-2 focus-visible:ring-border-focus"
                        />
                        <span>{permission.name} <span className="font-mono text-xs">({permission.value})</span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </fieldset>

          <fieldset disabled={!result} className="rounded-lg border border-border p-3">
            <legend className="px-1 text-sm font-medium text-primary">Special permission bits</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {([
                ['setuid', 'Set-user-ID', 4],
                ['setgid', 'Set-group-ID', 2],
                ['sticky', 'Sticky bit', 1],
              ] as const).map(([key, label, bit]) => (
                <label key={key} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-secondary">
                  <input
                    type="checkbox"
                    checked={Boolean(specialDigit & bit)}
                    onChange={event => updateSpecial(key, event.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary focus-visible:ring-2 focus-visible:ring-border-focus"
                  />
                  {label} <span className="font-mono text-xs">({bit})</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </ToolPanel>

      <ToolPanel>
        <section aria-labelledby="chmod-result-title" aria-live="polite" className="space-y-4">
          <div>
            <h2 id="chmod-result-title" className="font-medium text-primary">Permission result</h2>
            <p className="mt-1 text-sm text-secondary">Octal and symbolic formats update together with the controls.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-input-readonly p-3">
              <p className="text-xs text-secondary">Octal</p>
              <output aria-label="Octal permission mode" className="mt-1 block font-mono text-2xl font-semibold text-primary">{result?.octal ?? '—'}</output>
            </div>
            <div className="rounded-lg border border-border bg-input-readonly p-3">
              <p className="text-xs text-secondary">Symbolic</p>
              <output aria-label="Symbolic permission mode" className="mt-1 block break-all font-mono text-lg font-semibold text-primary">{result?.symbolic ?? '—'}</output>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {([
              ['Owner', result?.owner],
              ['Group', result?.group],
              ['Others', result?.others],
            ] as const).map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border p-2">
                <dt className="text-xs text-secondary">{label}</dt>
                <dd className="mt-1 font-mono text-lg text-primary">{value ?? '—'}</dd>
              </div>
            ))}
          </dl>

          <div>
            <label htmlFor="chmod-command" className="mb-1.5 block text-sm font-medium text-primary">Command template</label>
            <input
              id="chmod-command"
              type="text"
              readOnly
              value={result ? `chmod ${result.octal} -- /path/to/file` : ''}
              className={`min-h-11 w-full rounded-lg border border-border bg-input-readonly px-3 font-mono text-sm text-primary ${focusClass}`}
            />
            <button
              type="button"
              onClick={() => void copyCommand()}
              disabled={!result}
              className={`mt-2 min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${focusClass}`}
            >
              Copy command template
            </button>
            {copyMessage && <p role="status" className="mt-2 text-sm text-secondary">{copyMessage}</p>}
          </div>
          <p className="rounded-lg border border-border bg-input/40 p-3 text-xs leading-5 text-secondary">
            Lowercase <code className="font-mono">s</code>/<code className="font-mono">t</code> means the execute bit is also set; uppercase <code className="font-mono">S</code>/<code className="font-mono">T</code> means it is not. Sticky-bit behavior is primarily relevant to directories.
          </p>
        </section>
      </ToolPanel>
    </div>
  )
}
