import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'currency-converter',
  name: 'Currency Converter',
  description: 'Convert currencies with optional Frankfurter reference rates or a custom rate; amounts stay in your browser.',
  icon: 'fa-solid fa-dollar-sign',
  color: '#10b981',
  badge: '',
  href: '/currency-converter',
  categoryId: 'converter',
  status: 'implemented',
  exampleInput: '100',
  defaultOptions: { from: 'USD', to: 'EUR', rate: '1', precision: '2' },
  outputExtension: 'json',
}
