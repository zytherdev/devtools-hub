import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'ascii-converter',
  name: 'ASCII Converter',
  description: 'Convert 7-bit ASCII text to decimal, hexadecimal, or fixed-width binary codes and decode codes back to text.',
  icon: 'fa-solid fa-code',
  color: '#f97316',
  badge: '',
  href: '/ascii-converter',
  categoryId: 'encoder',
  status: 'implemented',
  exampleInput: 'ASCII',
  defaultOptions: {
    mode: 'text-to-codes',
    base: 'decimal',
    binaryWidth: '7',
  },
  outputExtension: 'txt',
}
