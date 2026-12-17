# URL Encoder/Decoder

**Status:** Implemented

Encode and decode URL components with UTF-8 percent-encoding; does not parse or normalize full URLs.

## Availability

Available at /url-encoder. The connected processor downloads results as .txt.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"Hello, world! & 100%"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{
  "operation": "encode"
}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) defines accepted keys, aliases, validation, and input/output limits; focused tests show representative behavior.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.
This operates on a URL component using encodeURIComponent/decodeURIComponent; it does not parse, normalize, or validate a complete URL.
The decoder preserves literal `+` characters (it does not apply form/query-string `+`-to-space rules). It rejects malformed percent escapes, invalid UTF-8, and unpaired UTF-16 surrogates. Processing limits are 1 MiB of input text when encoding, 6 MiB of encoded output, 3 MiB of encoded input when decoding, and 1 MiB of decoded output; limits are measured in JavaScript string code units (UTF-16).

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/url-encoder.test.cjs](../../../tests/tools/url-encoder.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
