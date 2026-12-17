import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "csv-formatter",
  "name": "CSV Formatter",
  "description": "Detect or choose input and output delimiters, trim cells, skip blank lines, and normalize valid CSV.",
  "icon": "fa-solid fa-table",
  "color": "#6366f1",
  "badge": "",
  "href": "/csv-formatter",
  "categoryId": "data",
  "status": "implemented",
  "exampleInput": "name,category,free\nJSON Formatter,data,true\nUUID Generator,generator,true",
  "defaultOptions": {
    "delimiter": "auto",
    "outputDelimiter": ",",
    "trimWhitespace": "false",
    "skipEmptyRows": "true"
  },
  "outputExtension": "csv"
}
