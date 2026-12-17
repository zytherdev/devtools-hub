import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "xml-formatter",
  "name": "XML Formatter",
  "description": "Validate and pretty-print XML in your browser with adjustable indentation while preserving mixed text content. Whitespace between child elements may be normalized; minification is not available.",
  "icon": "fa-solid fa-code",
  "color": "#f97316",
  "badge": "",
  "href": "/xml-formatter",
  "categoryId": "data",
  "status": "implemented",
  "exampleInput": "<?xml version=\"1.0\"?><catalog><item id=\"1\"><name>DevTools</name><active>true</active></item></catalog>",
  "defaultOptions": { "indentSize": "2" },
  "outputExtension": "xml"
}
