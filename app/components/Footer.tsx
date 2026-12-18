import Link from 'next/link'
import { allTools, categories, quickTools } from '../lib/utils/tools'
import Image from 'next/image'

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] lg:px-12">
        <div>
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-[-.035em] text-primary">
            <Image src="/assets/icons/devtools-hub-mark.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl" />
            <span>DevTools<span className="text-accent">Hub</span></span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-secondary">A practical, open-source toolkit for developers. Most utilities run locally in your browser; tools that make external requests disclose what they send.</p>
          <a href="https://github.com/zytherdev/devtools-hub" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-secondary transition hover:text-primary"><i className="fa-brands fa-github" aria-hidden="true" /> Source on GitHub <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" aria-hidden="true" /></a>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted">Popular</h2>
          <ul className="mt-4 space-y-3">{quickTools.slice(0, 5).map(tool => <li key={tool.id}><Link href={tool.href} className="text-sm text-secondary transition hover:text-primary">{tool.name}</Link></li>)}</ul>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted">Explore</h2>
          <ul className="mt-4 space-y-3">{categories.slice(0, 5).map(category => <li key={category.id}><Link href={`/category/${category.id}`} className="text-sm text-secondary transition hover:text-primary">{category.name}</Link></li>)}</ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-5 text-xs text-secondary sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <span>© {new Date().getFullYear()} DevTools Hub <span className="mx-1 text-muted">·</span> {allTools.length} tools, {categories.length} categories</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-4 gap-y-2">
            <Link href="/about" className="transition hover:text-primary">About</Link>
            <Link href="/privacy" className="transition hover:text-primary">Privacy</Link>
            <Link href="/terms" className="transition hover:text-primary">Terms</Link>
            <Link href="/contributing" className="transition hover:text-primary">Contribute</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
