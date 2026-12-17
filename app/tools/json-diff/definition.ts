import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'json-diff',
  name: 'Comparador de JSON',
  description: 'Compare documentos JSON e visualize adições, remoções e substituições por caminho, com os valores anterior e novo.',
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
