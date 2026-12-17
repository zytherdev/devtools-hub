import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "json-to-xml",
  "name": "JSON to XML Converter",
  "description": "Convert JSON to XML elements; use -name keys for attributes and #text for mixed text content.",
  "icon": "fa-solid fa-code",
  "color": "#3b82f6",
  "badge": "",
  "href": "/json-to-xml",
  "categoryId": "data",
  "status": "implemented",
  "exampleInput": "{\n  \"catalog\": {\n    \"item\": [{ \"-id\": 1, \"#text\": \"First item\" }, { \"-id\": 2, \"#text\": \"Second item\" }]\n  }\n}",
  "defaultOptions": {
    "rootName": "root"
  },
  "outputExtension": "xml"
}
