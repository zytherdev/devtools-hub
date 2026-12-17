# HTML Beautifier

**Status:** Implemented

Formats common block-level HTML with two-space indentation. Inline text and the whitespace between inline elements remain unchanged. Content inside `pre`, `script`, `style`, `textarea`, and `title` is kept intact.

## Availability

Available at `/html-beautifier`. The connected processor downloads results as `.txt`.

## Input and limitations

The formatter uses a lightweight tokenizer, not a browser-grade HTML parser. It does not validate markup, repair unclosed tags, or reproduce browser error recovery. It recognizes quoted tag attributes, comments, common void elements, and common block tags. Whitespace between adjacent block tags may be normalized as formatting whitespace; use a validator separately when markup correctness matters.

Input is limited to 250,000 UTF-16 code units, nesting to 100 levels, and formatted output to 4,000,000 UTF-16 code units. The UI's options object is currently unused.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page:

~~~html
<main><h1>Tools</h1><p>Format this markup.</p><ul><li>Fast</li><li>Private</li></ul></main>
~~~

## Processing and privacy

Formatting runs in the browser and does not intentionally send input to a formatting service. Standard site hosting and asset requests are described in the project privacy page. Avoid pasting sensitive content into a page if your environment's browser extensions or site instrumentation are not trusted.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): tokenizer, formatting behavior, and input/output limits.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- Focused tests: [tests/tools/html-beautifier.test.cjs](../../../tests/tools/html-beautifier.test.cjs).

Before submitting changes, run `node --test tests/tools/html-beautifier.test.cjs`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
