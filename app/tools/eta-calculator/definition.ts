import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'eta-calculator',
  name: 'ETA Calculator',
  description: 'Estimate a journey arrival time or task completion from progress, elapsed time, or throughput.',
  icon: 'fa-solid fa-hourglass-half',
  color: '#3b82f6',
  badge: '',
  href: '/eta-calculator',
  categoryId: 'date',
  status: 'implemented',
  exampleInput: '{\n  "distance": 120,\n  "distanceUnit": "km",\n  "speed": 80,\n  "speedUnit": "km/h",\n  "departureAt": "2026-01-01T12:00:00.000Z",\n  "stopCount": 2,\n  "stopMinutes": 15\n}',
  defaultOptions: {},
  outputExtension: 'json',
}
