import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'timestamp-converter',
  name: 'Timestamp Converter',
  description: 'Convert timezone-aware ISO-8601 dates and Unix timestamps in seconds, milliseconds, microseconds, or nanoseconds with up to nanosecond precision.',
  icon: 'fa-solid fa-clock',
  color: '#f59e0b',
  badge: '',
  href: '/timestamp-converter',
  categoryId: 'converter',
  status: 'implemented',
  exampleInput: '2026-01-01T00:00:00Z',
  defaultOptions: { mode: 'iso-to-epoch' },
  outputExtension: 'json',
}
