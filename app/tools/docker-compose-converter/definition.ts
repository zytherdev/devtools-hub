import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  id: 'docker-compose-converter',
  name: 'Docker Run to Compose',
  description: 'Convert a docker run command, including --mount options, into a Compose v3 service without executing it.',
  icon: 'fa-brands fa-docker',
  color: '#2496ed',
  badge: '',
  href: '/docker-compose-converter',
  categoryId: 'database',
  status: 'implemented',
  exampleInput: 'docker run --name api -p 8080:80 --mount type=bind,src=./data,dst=/var/lib/app,readonly nginx:alpine nginx -g "daemon off;"',
  defaultOptions: {},
  outputExtension: 'yaml',
}
