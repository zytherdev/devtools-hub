import type { ToolStatus } from '@/app/tools/types'

type PageIntroProps = {
  title: string
  description: string
  icon: string
  color?: string
  eyebrow?: string
  status?: ToolStatus
}

export function PageIntro({ title, description, icon, color = 'var(--color-accent)', eyebrow, status }: PageIntroProps) {
  const statusLabel = status === 'implemented' ? 'Implemented tool' : 'Planned tool'
  return (
    <header className="mb-9 border-b border-border pb-7 sm:mb-10 sm:pb-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ color, backgroundColor: `${color}15` }}>
          <i className={`${icon} text-base`} aria-hidden="true" />
        </span>
        {status === 'implemented' ? <span className="inline-flex items-center gap-2 rounded-full bg-badge px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-badge"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Ready to use</span> : status === 'planned' ? <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-amber-800 dark:bg-amber-950/50 dark:text-amber-200" aria-label={statusLabel}>Planned</span> : eyebrow && <span className="rounded-full border border-border bg-card px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-secondary">{eyebrow}</span>}
      </div>
      <h1 className="text-3xl font-semibold tracking-[-.05em] text-primary sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary sm:text-base sm:leading-7">{description}</p>
    </header>
  )
}
