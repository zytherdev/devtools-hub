import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'json-diff',
  name: 'JSON Diff',
  description: 'Compare JSON documents and review additions, removals, and replacements by path with before and after values.',
  icon: 'fa-solid fa-code',
  color: '#8b5cf6',
  badge: '',
  href: '/json-diff',
  categoryId: 'text',
  status: 'implemented',
  exampleInput: '{\n  "before": { "name": "Ada", "role": "engineer" },\n  "after": { "name": "Ada Lovelace", "active": true }\n}',
  defaultOptions: {},
  outputExtension: 'json',
}
