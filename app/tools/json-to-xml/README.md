# JSON to XML Converter

**Status:** Implemented

Convert JSON values into XML elements. Object properties become child elements; array items repeat the containing element name; scalar values become escaped text. Prefix an object key with `-` to emit an XML attribute (for example, `"-id": "42"`) and use `"#text"` for text content alongside child elements. Attribute and `#text` values must be scalar JSON values. Namespaces are not supported.

## Availability

Available at /json-to-xml. The connected processor downloads results as .xml.

## Example input

The catalog sample is stored in [definition.ts](definition.ts):

~~~json
{
  "catalog": {
    "item": [
      { "-id": 1, "#text": "First item" },
      { "-id": 2, "#text": "Second item" }
    ]
  }
}
~~~

With the default `rootName` of `root`, the output contains a `<root>` document element and repeated `<item>` elements with `id` attributes and text. Attributes and `#text` also work on the root object. A top-level array or scalar is wrapped in `<item>`.

## Validation and limits

- Input must be non-empty, valid JSON, and no larger than 1,048,576 JavaScript characters.
- XML element and attribute names use a conservative ASCII subset: start with an English letter or `_`, followed by English letters, digits, `.`, `_`, or `-`. Attribute names are encoded as object keys beginning with one `-`; colons/namespaces and other Unicode XML names are not supported. Invalid names fail with an error rather than being silently renamed and losing meaning.
- XML 1.0-forbidden control characters (including unpaired surrogate code units) are rejected. Text is escaped before output.
- Nesting is limited to 100 levels, JSON values to 100,000, and generated output to 4,194,304 JavaScript characters.
- `null` becomes an empty element or empty attribute, and empty arrays emit no elements, so those cases are not distinguishable from every possible XML representation. Attributes and `#text` only accept scalars; non-finite numbers and integer values outside JavaScript's safe-integer range are rejected. Fractional JSON numbers still use JavaScript number parsing and may be rounded; use JSON strings where exact numeric text matters.

Errors are thrown to the connected tool UI for display; there is no network request in the transformation logic. Site hosting and asset requests are described in the project privacy page. Review the implementation before using sensitive data.

## Default options

The options panel starts with this JSON:

~~~json
{
  "rootName": "root"
}
~~~

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): validation, limits, JSON-to-XML mapping, escaping, and typed run(input, options) entry point.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- Focused tests: [tests/tools/json-to-xml.test.cjs](../../../tests/tools/json-to-xml.test.cjs).

Before submitting changes, run `node --test tests/tools/json-to-xml.test.cjs`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
