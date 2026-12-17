# Unicode Converter

**Status:** Implemented

Convert between Unicode, UTF-8, UTF-16, and other encodings.

## Availability

Available at /unicode-converter. The connected processor downloads results as .txt.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"DevTools Hub — 🌱"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{
  "operation": "encode",
  "format": "codepoint"
}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) defines accepted keys, aliases, validation, and input/output limits; focused tests show representative behavior.

## Input limits and format behavior

Limits are counted in JavaScript string length (UTF-16 code units), not bytes: plain text and decoded output are capped at 1,048,576 code units; encoded input and encoded output are capped at 8,388,608 code units. Supplementary characters count as two code units. The converter rejects unpaired surrogates and malformed UTF-8 rather than silently replacing invalid data. JavaScript escape decoding accepts contiguous `\uXXXX` escapes; it does not evaluate JavaScript or parse arbitrary string literals.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/unicode-converter.test.cjs](../../../tests/tools/unicode-converter.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
