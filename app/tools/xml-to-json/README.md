# XML to JSON Converter

**Status:** Implemented

Convert an XML document to readable JSON in the browser. The root element becomes the top-level key, attributes use `@name`, repeated sibling elements become arrays, and non-whitespace text alongside child elements uses `#text`. Text-only elements and empty elements without attributes become string values.

## Availability

Available at /xml-to-json. The connected processor downloads results as .json.

## Example input and mapping

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
{
  "catalog": {
    "item": [
      { "@id": "1", "name": "DevTools" },
      { "@id": "2", "name": "Hub" }
    ]
  }
}
~~~

## Limits and conversion caveats

- Input is limited to 1,000,000 JavaScript characters, output to 5,000,000 characters, nesting to 256 levels, and the converted document to 100,000 elements.
- `DOCTYPE` declarations are rejected; external schemas are not fetched or validated.
- Namespaces remain literal qualified names (for example, `x:item`); namespace URIs are not interpreted.
- This is a practical conversion, not a lossless XML round-trip. Mixed-content text segments are combined under `#text`, whitespace-only text around child elements is ignored, and comments and processing instructions are not represented.

## Default options

The options panel starts with this JSON:

~~~json
{}
~~~

There are no configurable conversion options at present. The empty object is retained as the tool's options default; [logic.ts](logic.ts) validates XML and enforces the documented limits. Focused tests show representative behavior.

## Processing and privacy

The transformation runs in the browser and the tool logic makes no network requests or uploads. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/xml-to-json.test.cjs](../../../tests/tools/xml-to-json.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
