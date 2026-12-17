import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'mime-type-validator',
  name: 'MIME Type Validator',
  description: 'Inspect local file headers and compare recognizable MIME signatures with filename and browser type hints.',
  icon: 'fa-solid fa-file-circle-check',
  color: '#14b8a6',
  badge: '',
  href: '/mime-type-validator',
  categoryId: 'encoder',
  status: 'implemented',
  exampleInput: 'sample.png',
  defaultOptions: {},
  outputExtension: 'json',
}
