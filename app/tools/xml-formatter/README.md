# XML Formatter

**Status:** Implemented

Validate well-formed XML and pretty-print it in the browser. The formatter preserves mixed content (text adjacent to elements), CDATA, comments, processing instructions, declarations, and markup containing `>` inside quoted attributes. It does not provide a minify mode.

## Availability

Available at /xml-formatter. The connected processor downloads results as `.xml`.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page:

~~~xml
<?xml version="1.0"?><catalog><item id="1"><name>DevTools</name><active>true</active></item></catalog>
~~~

## Behavior and limits

- Blank input is rejected; input is limited to 1,000,000 JavaScript characters before parsing.
- XML well-formedness is checked with the browser's `DOMParser` (`application/xml`). Parser diagnostics vary by browser.
- Indentation is inserted for element-only content. Whitespace-only text between child elements is treated as formatting and normalized; without a schema or DTD, the tool cannot determine whether such whitespace is significant. Mixed content and `xml:space="preserve"` subtrees are left unformatted to avoid changing their text.
- This is formatting, not minification, canonicalization, schema validation, or external-entity resolution. No network request is made by the transformation itself.

## Default options

There are no formatting options; the defaults are `{}`.

## Processing and privacy

The transformation and XML parsing run locally in the browser. Input is not intentionally uploaded by this tool. Standard site hosting and asset requests are described in the project privacy page. Avoid using the tool for sensitive data if your environment or browser extensions are not trusted.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): input limits, browser parsing, and formatting behavior.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts) and the shared tool interface.
- Focused tests: [tests/tools/xml-formatter.test.cjs](../../../tests/tools/xml-formatter.test.cjs).

Before submitting changes, run `node --test tests/tools/xml-formatter.test.cjs`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
