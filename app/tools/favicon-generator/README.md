# Favicon Generator

**Status:** Implemented

Create a simple text-based favicon as a standalone SVG. Choose foreground and background hex colors and a rounded-square or circular background.

## Availability

Available at /favicon-generator. The processor returns and downloads one SVG file. It does not import or convert image files, and it does not create PNG, ICO, or multiple size variants.

## Input and limits

Enter text; the first three Unicode code points are used as the mark. XML-forbidden control characters and unpaired surrogates are discarded, and XML special characters are escaped. Empty or whitespace-only input produces the fallback mark `D`. Input longer than 4,096 JavaScript string characters is rejected with an error rather than processed.

Foreground and background accept 3-, 4-, 6-, or 8-digit hex colors (for example `#fff` or `#347a58`); other values use the documented defaults. `shape: "circle"` selects a circle; other values produce the rounded-square default.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"DH"
~~~

## Default options

~~~json
{
  "foreground": "#ffffff",
  "background": "#347a58",
  "shape": "rounded"
}
~~~

## Processing and privacy

Generation is a deterministic browser-side transformation and does not intentionally upload the text. Standard site hosting and asset requests are described in the project privacy page. The resulting SVG uses the viewer/browser's available Arial-compatible font; exact glyph appearance can vary by platform.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): SVG generation, XML-safe text handling, and the input length limit.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- Focused tests: [tests/tools/favicon-generator.test.cjs](../../../tests/tools/favicon-generator.test.cjs).

Before submitting changes, run `node --test tests/tools/favicon-generator.test.cjs` and `npm run check`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
