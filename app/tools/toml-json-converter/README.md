# TOML to JSON Converter

**Status:** Implemented

Convert TOML configuration files to JSON and vice versa.

## Availability

Available at /toml-json-converter. The connected processor downloads results as .txt.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
{
  "server": {
    "host": "localhost",
    "port": 8080
  }
}
~~~

## Default options

The options panel starts with this JSON:

~~~json
{
  "direction": "toml-to-json",
  "indent": "2"
}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) defines accepted keys, aliases, validation, and input/output limits; focused tests show representative behavior.

## Conversion limits

- Input and generated output are each limited to 5,000,000 characters; nested data is limited to 100 levels.
- JSON-to-TOML requires a root object. TOML has no `null` value, so JSON containing `null` cannot be converted. Non-finite numbers and integers outside JavaScript's safe integer range are also rejected rather than silently losing precision.
- TOML date/time values are emitted as ISO-formatted JSON strings. JSON cannot preserve TOML's temporal types, and the conversion does not retain the original TOML spelling or offset representation.
- This browser-side converter does not intentionally send the input to a conversion service. Treat other network requests made by the hosting site according to its privacy policy.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/toml-json-converter.test.cjs](../../../tests/tools/toml-json-converter.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
