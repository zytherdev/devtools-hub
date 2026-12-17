# HTML Entity Encoder/Decoder

**Status:** Implemented

Encode and decode textual HTML character references; this does not parse or sanitize HTML documents.

## Availability

Available at /html-encoder. The connected processor downloads results as .txt.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"<div title=\"hello & welcome\">A &amp; B</div>"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{
  "operation": "encode",
  "entityStyle": "named",
  "encodeNonAscii": "false"
}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) defines accepted keys, aliases, validation, and input/output limits; focused tests show representative behavior.

## Supported references and limits

- Encoding always escapes `&`, `<`, `>`, `"`, and `'`. `entityStyle` can be `"named"` (default), `"decimal"`, or `"hex"` to select the output form for these five characters. Set `encodeNonAscii` to the string `"true"` to encode other non-ASCII Unicode code points using the selected numeric style.
- Decoding supports decimal and hexadecimal numeric references and a deliberately limited, case-sensitive allowlist of common named references implemented in `logic.ts`; it is **not** a complete HTML5 named-character-reference table. Recognized references require a terminating semicolon. Unknown named references are preserved verbatim; malformed numeric syntax fails, while NUL, surrogate, out-of-range and oversized numeric values are replaced with U+FFFD, and legacy C1 values follow the [WHATWG numeric-reference rules](https://html.spec.whatwg.org/multipage/parsing.html#numeric-character-reference-end-state).
- Encoding accepts up to 1 MiB of UTF-16 input; decoding accepts up to 3 MiB. Either operation is bounded to 12 MiB of output. Invalid unpaired UTF-16 surrogates and malformed Unicode numeric references are rejected. These are textual substitutions, not HTML parsing, sanitization, or browser-equivalent rendering.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.
This performs bounded text substitution for HTML character references. It is not an HTML parser, sanitizer, or safe-HTML renderer.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/html-encoder.test.cjs](../../../tests/tools/html-encoder.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
