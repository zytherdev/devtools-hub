import type { MetadataRoute } from 'next'
import { allTools, categories } from '@/app/lib/utils/tools'
import { absoluteUrl } from '@/app/lib/seo'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    { path: '/', priority: 1, changeFrequency: 'weekly' as const },
    { path: '/about', priority: 0.4, changeFrequency: 'monthly' as const },
    { path: '/contributing', priority: 0.4, changeFrequency: 'monthly' as const },
    { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' as const },
    { path: '/terms', priority: 0.2, changeFrequency: 'yearly' as const },
  ]
  const toolPages = allTools
    .filter(tool => tool.status === 'implemented')
    .map(tool => ({ path: tool.href, priority: 0.8, changeFrequency: 'monthly' as const }))
  const categoryPages = categories
    .map(category => ({ path: `/category/${category.id}`, priority: 0.6, changeFrequency: 'weekly' as const }))

  return [...staticPages, ...categoryPages, ...toolPages].map(({ path, priority, changeFrequency }) => ({
    url: absoluteUrl(path),
    priority,
    changeFrequency,
  }))
}
