import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'line-sorter',
  name: 'Ordenador de linhas',
  description: 'Sort lines alphabetically, naturally, numerically, or by length, with filters for duplicates and blank lines.',
  icon: 'fa-solid fa-sort',
  color: '#10b981',
  badge: '',
  href: '/line-sorter',
  categoryId: 'text',
  status: 'implemented',
  exampleInput: 'file10.txt\nfile2.txt\nfile1.txt\nnotes',
  defaultOptions: { order: 'alphabetical-asc', unique: 'false', trimWhitespace: 'false', ignoreEmpty: 'false' },
  outputExtension: 'txt',
}
