import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'http-status-codes',
  name: 'HTTP Status Codes',
  description: 'Search a curated offline snapshot of registered HTTP status codes, including reserved and obsolete entries.',
  icon: 'fa-solid fa-code',
  color: '#3b82f6',
  badge: '',
  href: '/http-status-codes',
  categoryId: 'misc',
  status: 'implemented',
  exampleInput: '404',
  defaultOptions: { category: 'all' },
  outputExtension: 'json',
}
