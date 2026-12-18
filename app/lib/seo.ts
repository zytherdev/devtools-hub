import type { Metadata } from 'next'

export const SITE_ORIGIN = 'https://devtools.zyther.dev'
export const SITE_NAME = 'DevTools Hub'
export const DEFAULT_SOCIAL_IMAGE = '/opengraph-image'

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).toString()
}

function fitDescription(description: string): string {
  const normalized = description.replace(/\s+/g, ' ').trim()
  if (normalized.length <= 160) return normalized
  const shortened = normalized.slice(0, 157)
  const wordBoundary = shortened.lastIndexOf(' ')
  return `${shortened.slice(0, wordBoundary > 120 ? wordBoundary : 157).trimEnd()}…`
}

export function createToolSeoTitle(name: string): string {
  return `${name} Online`
}

export function createToolSeoDescription(name: string, description: string): string {
  const core = `${name}: ${description.replace(/\s+/g, ' ').trim()}`
  const expanded = core.length < 140
    ? `${core} Use this free online tool in your browser—no installation required.`
    : core
  return fitDescription(expanded)
}

export function createPageMetadata({
  title,
  description,
  path,
  imagePath,
  noIndex = false,
  keywords,
}: {
  title: string
  description: string
  path: string
  imagePath?: string
  noIndex?: boolean
  keywords?: string[]
}): Metadata {
  const url = absoluteUrl(path)
  const image = imagePath ? absoluteUrl(imagePath) : undefined
  const finalDescription = fitDescription(description)
  return {
    title,
    description: finalDescription,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      url,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description: finalDescription,
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: `${title} — ${SITE_NAME}` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SITE_NAME}`,
      description: finalDescription,
      ...(image ? { images: [{ url: image, alt: `${title} — ${SITE_NAME}` }] } : {}),
    },
  }
}
