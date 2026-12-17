# Markdown to HTML

**Status:** Implemented

Convert Markdown to HTML instantly. Preview the result in real-time.

## Availability

Available at /markdown-to-html. The connected processor downloads results as .html.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"# Hello, developer\n\nTurn **Markdown** into HTML.\n\n- Fast\n- In your browser\n\n[Learn more](https://example.com)"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{}
~~~

The converter accepts up to 200,000 JavaScript characters per input. Longer input is rejected before conversion to keep browser processing bounded. There are no configurable options.

Supported syntax includes headings, unordered and ordered lists, blockquotes, horizontal rules, fenced code blocks, inline code, emphasis, strong emphasis, and links. This is a small converter, not a full CommonMark implementation: nested block structures, tables, images, and other advanced Markdown features are not implemented, and each non-empty ordinary line is emitted as its own paragraph.

Links are kept only for `http:`/`https:` URLs without embedded credentials, `mailto:`, fragments, and unambiguous site-root paths such as `/docs`. Unsupported or ambiguous destinations (including protocol-relative `//host` URLs, backslash paths, and script schemes) become `#`. Raw HTML remains escaped rather than being interpreted.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input; link validation does not fetch or contact destination URLs. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/markdown-to-html.test.cjs](../../../tests/tools/markdown-to-html.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
