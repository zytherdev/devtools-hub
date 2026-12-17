import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "json-schema-generator",
  "name": "JSON Schema Generator",
  "description": "Infer JSON Schema from sample data or validate JSON against Draft 7 and 2020-12 schemas.",
  "icon": "fa-solid fa-diagram-project",
  "color": "#8b5cf6",
  "badge": "",
  "href": "/json-schema-generator",
  "categoryId": "data",
  "status": "implemented",
  "exampleInput": "{\n  \"name\": \"Ada\",\n  \"active\": true,\n  \"roles\": [\"editor\", \"admin\"]\n}",
  "defaultOptions": {
    "mode": "infer",
    "draft": "2020-12",
    "required": "observed",
    "additionalProperties": "true",
    "inferEnums": "false",
    "indent": "2",
    "title": "Example"
  },
  "outputExtension": "json"
}
