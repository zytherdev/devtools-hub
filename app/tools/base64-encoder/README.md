# Base64 Encoder/Decoder

**Status:** Implemented

Encode UTF-8 text or local binary files as Base64, and decode Base64 into the original bytes. The UI provides explicit URL-safe alphabet, padding, whitespace, and unpadded-input controls.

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
Text input is encoded as UTF-8 and rejects unpaired UTF-16 surrogates rather than silently replacing them. The dedicated file mode reads local binary files as bytes and preserves arbitrary byte values. Decoding returns the original bytes for download, with an optional preview only when they form valid UTF-8 text; a leading U+FEFF is preserved in the preview.
Encoding and decoded output are limited to 64 MiB; encoded input is also capped before processing. Decoding rejects malformed UTF-8 only for the optional text preview, not for binary output. In decode mode, whitespace and missing padding are rejected unless their respective `allowWhitespace` and `allowUnpadded` options are enabled; whitespace tolerance is limited to ASCII whitespace.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/base64-encoder.test.cjs](../../../tests/tools/base64-encoder.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
