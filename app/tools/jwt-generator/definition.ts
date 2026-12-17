import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "jwt-generator",
  "name": "JWT Generator",
  "description": "Generate local HS256 JWTs with validated payloads and a minimum 256-bit signing secret.",
  "icon": "fa-solid fa-key",
  "color": "#ec4899",
  "badge": "",
  "href": "/jwt-generator",
  "categoryId": "encoder",
  "status": "implemented",
  "exampleInput": "{\"sub\":\"demo\",\"role\":\"developer\"}",
  "defaultOptions": {
    "secret": ""
  },
  "outputExtension": "txt"
}
