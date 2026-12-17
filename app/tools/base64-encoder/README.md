# Base64 Encoder/Decoder

**Status:** Implemented

Encode or decode Unicode text as UTF-8 Base64, with URL-safe alphabet and padding controls.

## Availability

Available at /base64-encoder. The connected processor downloads results as .txt.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"DevTools Hub — text is encoded as UTF-8."
~~~

## Default options

The options panel starts with this JSON:

~~~json
{
  "operation": "encode",
  "urlSafe": "false",
  "padding": "true",
  "allowWhitespace": "false",
  "allowUnpadded": "false"
}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) and its Base64 helper define accepted keys, aliases, validation, and processing limits; focused tests show representative behavior.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.
This tool converts well-formed Unicode text using UTF-8 and rejects unpaired UTF-16 surrogates instead of silently replacing them. It does not read arbitrary binary files.
Both encoding and decoding are limited to 64 MiB of UTF-8 data; the decoder also caps encoded input before processing. Decoding rejects malformed UTF-8, and a leading U+FEFF is preserved as text. In decode mode, whitespace and missing padding are rejected unless their respective `allowWhitespace` and `allowUnpadded` options are enabled; whitespace tolerance is limited to ASCII whitespace.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/base64-encoder.test.cjs](../../../tests/tools/base64-encoder.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
