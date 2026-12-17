import type { ToolDefinition } from '@/app/tools/types'

export const tool: ToolDefinition = {
  "id": "color-converter",
  "name": "Color Converter",
  "description": "Convert HEX, RGB, HSL, HSV, HWB, CMYK, and supported named colors. Preview WCAG contrast and hue harmonies.",
  "icon": "fa-solid fa-palette",
  "color": "#ec4899",
  "badge": "",
  "href": "/color-converter",
  "categoryId": "converter",
  "status": "implemented",
  "exampleInput": "hwb(217 23% 4%)",
  "defaultOptions": { "format": "hex" },
  "outputExtension": "txt"
}
