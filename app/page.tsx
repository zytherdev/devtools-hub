'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ToolCard } from './components/ToolCard'
import { categories, allTools, quickTools } from './lib/utils/tools'

export default function Home() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')

  const tools = useMemo(() => {
    const source = category === 'all'
      ? allTools
      : categories.find(item => item.id === category)?.tools ?? []
    const term = query.trim().toLocaleLowerCase()
    return term
      ? source.filter(tool => `${tool.name} ${tool.description} ${tool.id} ${tool.categoryId}`.toLocaleLowerCase().includes(term))
      : source
  }, [category, query])

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 sm:px-8 lg:px-12">
      <section className="hub-hero mt-6 grid grid-cols-1 gap-10 overflow-hidden rounded-[2rem] px-5 py-8 sm:px-10 sm:py-12 lg:mt-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] lg:items-center lg:px-14 lg:py-16">
        <div className="relative z-10 min-w-0">
          <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.18em] text-accent">
            <span className="h-2 w-2 rounded-full bg-accent" /> The developer workbench
          </p>
          <h1 className="max-w-3xl text-[2.8rem] font-semibold leading-[1.03] tracking-[-.065em] text-primary sm:text-6xl lg:text-[4.5rem]">
            More flow.<br />
            <span className="text-accent">Less busywork.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-secondary sm:text-lg sm:leading-8">
            Practical tools for the small things that slow you down. Format, inspect, convert and generate—right where you work.
          </p>
          <label className="hub-search mt-8 flex w-full min-w-0 max-w-2xl items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2 shadow-sm transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10">
            <i className="fa-solid fa-magnifying-glass text-secondary" aria-hidden="true" />
            <span className="sr-only">Search all developer tools</span>
            <input
              value={query}
              onChange={event => { setQuery(event.target.value); setCategory('all') }}
              type="search"
              placeholder="What are you trying to do?"
              className="min-w-0 flex-1 bg-transparent py-3 text-sm text-primary outline-none placeholder:text-muted sm:text-base"
              aria-label="Search all developer tools"
            />
            {query && <button type="button" onClick={() => setQuery('')} className="rounded-lg px-2 py-1 text-xs font-medium text-secondary hover:bg-hover hover:text-primary">Clear</button>}
            <span className="hidden rounded-md border border-border bg-panel px-2 py-1 text-[10px] font-medium text-muted sm:inline">{tools.length} results</span>
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-secondary sm:text-sm">
            <span className="inline-flex items-center gap-2"><i className="fa-solid fa-lock text-accent" aria-hidden="true" /> Local-first by design</span>
            <span className="inline-flex items-center gap-2"><i className="fa-brands fa-github text-accent" aria-hidden="true" /> Open source</span>
            <span className="inline-flex items-center gap-2"><i className="fa-solid fa-user-check text-accent" aria-hidden="true" /> No account needed</span>
          </div>
        </div>

        <aside className="relative z-10 min-w-0 rounded-3xl border border-border/70 bg-card/80 p-4 shadow-raised backdrop-blur sm:p-7" aria-label="Popular tools">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.17em] text-muted">Start here</p>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-primary sm:text-2xl">A few quick wins.</h2>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-accent/10 text-accent"><i className="fa-solid fa-arrow-down-short-wide" aria-hidden="true" /></span>
          </div>
          <div className="divide-y divide-border">
            {quickTools.slice(0, 4).map((tool, index) => (
              <Link key={tool.id} href={tool.href} className="group flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-panel text-sm text-accent transition group-hover:bg-action group-hover:text-action"><i className={tool.icon} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-primary">{tool.name}</span>
                  <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-secondary">{tool.description}</span>
                </span>
                <span className="mr-1 text-[10px] font-semibold tabular-nums text-muted">0{index + 1}</span>
                <i className="fa-solid fa-arrow-up-right-from-square text-xs text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
              </Link>
            ))}
          </div>
          <Link href="#toolbox" className="mt-6 flex items-center justify-between rounded-xl bg-panel px-4 py-3 text-sm font-semibold text-primary transition hover:bg-hover">
            Browse the full toolkit <i className="fa-solid fa-arrow-right text-xs text-accent" aria-hidden="true" />
          </Link>
        </aside>
        <div className="hub-hero-orb" aria-hidden="true" />
      </section>

      <section id="toolbox" className="scroll-mt-24 pt-16 sm:pt-20" aria-label="Browse tools">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-accent">The toolbox</p>
            <h2 className="text-2xl font-semibold tracking-[-.04em] text-primary sm:text-3xl">Find your next tool.</h2>
            <p className="mt-2 text-sm text-secondary">{allTools.length} focused utilities across {categories.length} categories.</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-secondary" aria-live="polite"><span className="font-semibold text-primary">{tools.length}</span> shown</p>
            <div className="flex rounded-xl border border-border bg-card p-1" aria-label="Choose tool layout">
              <button onClick={() => setView('grid')} aria-label="Grid view" aria-pressed={view === 'grid'} className={`grid h-8 w-8 place-items-center rounded-lg text-sm transition ${view === 'grid' ? 'bg-hover text-primary' : 'text-muted hover:text-primary'}`}><i className="fa-solid fa-grip" aria-hidden="true" /></button>
              <button onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'} className={`grid h-8 w-8 place-items-center rounded-lg text-sm transition ${view === 'list' ? 'bg-hover text-primary' : 'text-muted hover:text-primary'}`}><i className="fa-solid fa-list" aria-hidden="true" /></button>
            </div>
          </div>
        </div>

        <div className="mb-7 flex gap-2 overflow-x-auto pb-2" aria-label="Filter tools by category">
          <button onClick={() => setCategory('all')} aria-pressed={category === 'all'} className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${category === 'all' ? 'bg-action text-action' : 'border border-border bg-card text-secondary hover:bg-hover hover:text-primary'}`}>
            All tools <span className="ml-1 opacity-65">{allTools.length}</span>
          </button>
          {categories.map(item => (
            <button key={item.id} onClick={() => setCategory(item.id)} aria-pressed={category === item.id} className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${category === item.id ? 'bg-action text-action' : 'border border-border bg-card text-secondary hover:bg-hover hover:text-primary'}`}>
              <i className={`${item.icon} mr-2`} aria-hidden="true" />{item.name}<span className="ml-1.5 opacity-60">{item.tools.length}</span>
            </button>
          ))}
        </div>

        {tools.length ? (
          <div className={view === 'grid' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid grid-cols-1 gap-2.5'}>
            {tools.map(tool => <ToolCard key={tool.id} {...tool} viewMode={view} />)}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-panel text-secondary"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /></span>
            <h3 className="mt-4 font-semibold text-primary">No tools found</h3>
            <p className="mt-1 text-sm text-secondary">Try a different search or clear the category filter.</p>
            <button onClick={() => { setQuery(''); setCategory('all') }} className="mt-4 text-sm font-semibold text-accent hover:underline">Reset filters</button>
          </div>
        )}
      </section>
    </main>
  )
}
