'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import type { ToolDefinition } from '../lib/utils/tools'
import { categories } from '../lib/utils/tools'

type ToolCardProps = ToolDefinition & { viewMode?: 'grid' | 'list' }

export function ToolCard({ name, description, icon, color, status, href, categoryId, viewMode = 'grid' }: ToolCardProps) {
  const categoryName = categories.find(item => item.id === categoryId)?.name ?? categoryId
  const planned = status !== 'implemented'
  const className = viewMode === 'list' ? 'tool-card tool-card-list group' : 'tool-card group'

  return (
    <Link href={href} className="block h-full rounded-[1.15rem] focus-visible:outline-offset-4" aria-label={`${name}: ${description}`}>
      <motion.article
        whileHover={{ y: -2 }}
        transition={{ duration: .16 }}
        className={className}
        style={{ '--tool-color': color } as React.CSSProperties}
      >
        <span className="icon" style={{ color }} aria-hidden="true"><i className={icon} /></span>
        <span className="tool-card-copy">
          <span className="flex items-start justify-between gap-2">
            <h3>{name}</h3>
            {planned && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">Planned</span>}
          </span>
          <p className={viewMode === 'grid' ? 'line-clamp-2' : 'line-clamp-1'}>{description}</p>
        </span>
        <span className="tool-card-meta flex items-center justify-between gap-3 text-[11px] font-medium text-secondary">
          <span className="truncate rounded-full bg-panel px-2.5 py-1">{categoryName}</span>
          <span className="inline-flex shrink-0 items-center gap-2 text-accent transition group-hover:gap-2.5">
            Open <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
          </span>
        </span>
      </motion.article>
    </Link>
  )
}
