import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'sitemap-generator',
  name: 'Sitemap Generator',
  description: 'Generate a validated XML sitemap from absolute URLs on a single host.',
  icon: 'fa-solid fa-sitemap',
  color: '#3b82f6',
  badge: '',
  href: '/sitemap-generator',
  categoryId: 'generator',
  status: 'implemented',
  exampleInput: 'https://example.com/\nhttps://example.com/about',
  defaultOptions: { changeFrequency: '', priority: '', lastModified: '' },
  outputExtension: 'xml',
}
