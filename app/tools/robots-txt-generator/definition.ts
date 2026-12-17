import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'robots-txt-generator',
  name: 'Robots.txt Generator',
  description: 'Build a validated robots.txt file with separate crawler groups, allow/disallow paths, sitemap URLs and optional crawl delay.',
  icon: 'fa-solid fa-robot',
  color: '#6b7280',
  badge: '',
  href: '/robots-txt-generator',
  categoryId: 'generator',
  status: 'implemented',
  exampleInput: '/admin/\n/private/',
  defaultOptions: { userAgent: '*', allow: '/', crawlDelay: '', sitemap: '' },
  outputExtension: 'txt',
}
