import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'email-validator',
  name: 'Email Validator',
  description: 'Check one email address against practical ASCII SMTP syntax, including quoted local parts and address literals; no DNS or mailbox checks are performed.',
  icon: 'fa-solid fa-envelope',
  color: '#3b82f6',
  badge: '',
  href: '/email-validator',
  categoryId: 'security',
  status: 'implemented',
  exampleInput: 'alex.lee+updates@example.co.uk',
  defaultOptions: {},
  outputExtension: 'json',
}
