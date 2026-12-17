import type { Metadata } from 'next'
import Link from 'next/link'
import { absoluteUrl, DEFAULT_SOCIAL_IMAGE, SITE_NAME } from '@/app/lib/seo'

export const metadata: Metadata = {
  title: 'Page not found | DevTools Hub',
  description: 'The requested page could not be found.',
  robots: { index: false, follow: true },
  openGraph: {
    title: `Page not found | ${SITE_NAME}`,
    description: 'The requested page could not be found.',
    url: absoluteUrl('/'),
    siteName: SITE_NAME,
    images: [{ url: absoluteUrl(DEFAULT_SOCIAL_IMAGE), width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Page not found | ${SITE_NAME}`,
    description: 'The requested page could not be found.',
    images: [absoluteUrl(DEFAULT_SOCIAL_IMAGE)],
  },
}

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[55vh] w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-secondary">Error 404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary">Page not found</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-secondary">The address may be incorrect, or the page may have moved.</p>
      <Link href="/" className="btn btn-primary mt-6">Browse developer tools</Link>
    </main>
  )
}
