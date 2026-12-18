'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { categories, allTools, type ToolDefinition } from '../lib/utils/tools'
import { useTheme } from '../providers/ThemeProvider'

type SearchResultsProps = {
  query: string
  results: ToolDefinition[]
  onSelect: () => void
  id: string
}

function SearchResults({ query, results, onSelect, id }: SearchResultsProps) {
  if (!query) return null
  return (
    <div id={id} className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-card p-1.5 shadow-xl" aria-label="Tool search results">
      {results.length ? (
        <ul role="listbox" aria-label="Matching tools" className="max-h-[min(65vh,28rem)] overflow-auto">
          {results.map(tool => (
            <li key={tool.id} role="option" aria-selected="false">
              <Link href={tool.href} onClick={onSelect} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-hover">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-panel" style={{ color: tool.color }}><i className={tool.icon} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-primary">{tool.name}</span>
                  <span className="block truncate text-xs text-secondary">{tool.description}</span>
                </span>
                <i className="fa-solid fa-arrow-up-right-from-square ml-auto text-xs text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="px-4 py-5 text-center text-sm text-secondary">No tools match “{query}”.</p>}
    </div>
  )
}

export function Header() {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const desktopSearch = useRef<HTMLInputElement>(null)
  const mobileSearch = useRef<HTMLInputElement>(null)
  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    if (!term) return []
    return allTools.filter(tool => `${tool.name} ${tool.description} ${tool.id}`.toLocaleLowerCase().includes(term)).slice(0, 7)
  }, [query])

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        const input = window.matchMedia('(min-width: 768px)').matches ? desktopSearch.current : mobileSearch.current
        input?.focus()
        setMenuOpen(false)
      }
      if (event.key === 'Escape') setQuery('')
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  const clearSearch = () => setQuery('')
  const searchField = (mobile = false) => {
    const resultsId = mobile ? 'tool-search-results-mobile' : 'tool-search-results'
    return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor={mobile ? 'global-tool-search-mobile' : 'global-tool-search'}>Search tools</label>
      <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-secondary" aria-hidden="true" />
      <input
        ref={mobile ? mobileSearch : desktopSearch}
        id={mobile ? 'global-tool-search-mobile' : 'global-tool-search'}
        value={query}
        onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === 'Escape') clearSearch() }}
        placeholder="Search all tools…"
        className="w-full rounded-xl border border-border bg-panel py-2.5 pl-10 pr-20 text-sm text-primary placeholder:text-secondary outline-none transition focus:border-accent focus:bg-card focus:ring-4 focus:ring-accent/10"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={Boolean(query)}
        aria-controls={query ? resultsId : undefined}
      />
      {!mobile && <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] text-secondary">⌘ K</kbd>}
      <SearchResults id={resultsId} query={query} results={results} onSelect={clearSearch} />
    </div>
    )
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[4.35rem] max-w-[1440px] items-center gap-4 px-4 sm:px-8 lg:px-12">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="DevTools Hub home">
          <Image src="/assets/icons/devtools-hub-mark.png" alt="" width={36} height={36} priority className="h-9 w-9 shrink-0 rounded-xl" />
          <span className="hidden font-semibold tracking-[-.035em] text-primary sm:inline">DevTools<span className="text-accent">Hub</span></span>
        </Link>

        <div className="mx-auto hidden w-full max-w-sm md:block">{searchField()}</div>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === '/' ? 'page' : undefined} className={clsx('nav-link rounded-xl px-3 py-2 text-sm', pathname === '/' && 'bg-hover text-primary')}>Tools</Link>
          <div className="relative">
            <button type="button" onClick={() => setCategoriesOpen(value => !value)} className="nav-link flex items-center gap-2 rounded-xl px-3 py-2 text-sm" aria-expanded={categoriesOpen} aria-haspopup="true">Categories <i className="fa-solid fa-chevron-down text-[9px]" aria-hidden="true" /></button>
            {categoriesOpen && <div className="absolute right-0 top-full mt-2 max-h-[70vh] w-72 overflow-auto rounded-2xl border border-border bg-card p-2 shadow-xl">{categories.map(category => <Link key={category.id} href={`/category/${category.id}`} onClick={() => setCategoriesOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-secondary hover:bg-hover hover:text-primary"><span className="flex items-center gap-2.5"><i className={category.icon} style={{ color: category.color }} aria-hidden="true" />{category.name}</span><span className="text-xs tabular-nums text-muted">{category.tools.length}</span></Link>)}</div>}
          </div>
          <Link href="/about" className="nav-link rounded-xl px-3 py-2 text-sm">About</Link>
        </nav>

        <button type="button" onClick={toggleTheme} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border text-secondary transition hover:bg-hover hover:text-primary" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}><i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`} aria-hidden="true" /></button>
        <button type="button" onClick={() => setMenuOpen(value => !value)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border text-secondary transition hover:bg-hover hover:text-primary md:hidden" aria-label="Toggle navigation" aria-expanded={menuOpen}><i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true" /></button>
      </div>

      <div className="border-t border-border/70 px-4 py-3 md:hidden">
        <div className="mx-auto max-w-[1440px]">{searchField(true)}</div>
      </div>

      {menuOpen && <nav className="grid max-h-[70vh] gap-1 overflow-auto border-t border-border bg-card px-4 py-3 md:hidden" aria-label="Mobile navigation">
        <Link href="/" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-medium text-primary hover:bg-hover">All tools</Link>
        {categories.map(category => <Link key={category.id} href={`/category/${category.id}`} onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-secondary hover:bg-hover"><span>{category.name}</span><span className="text-xs text-muted">{category.tools.length}</span></Link>)}
        <Link href="/about" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2.5 text-sm text-secondary hover:bg-hover">About</Link>
        <Link href="/contributing" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2.5 text-sm text-secondary hover:bg-hover">Contribute</Link>
      </nav>}
    </header>
  )
}
