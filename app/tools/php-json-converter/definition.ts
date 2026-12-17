import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "php-json-converter",
  "name": "PHP ↔ JSON Converter",
  "description": "Convert supported PHP arrays and serialized values to JSON, or JSON values to safe PHP array literals.",
  "icon": "fa-brands fa-php",
  "color": "#777bb4",
  "badge": "",
  "href": "/php-json-converter",
  "categoryId": "data",
  "status": "implemented",
  "exampleInput": "array(\"name\" => \"Ada\", \"active\" => true, \"roles\" => array(\"editor\", \"admin\"))",
  "defaultOptions": {
    "direction": "php-to-json",
    "format": "auto",
    "indent": "2",
    "forceObject": "false"
  },
  "outputExtension": "json"
}
