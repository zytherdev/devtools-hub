# CSV Formatter

**Status:** Implemented

Normalize CSV quoting and record line endings, validate CSV syntax, and select an input delimiter. The output remains CSV; this tool does not display a table preview, infer data types, or reshape columns.

## Use

Available at `/csv-formatter`. Choose comma, semicolon, tab, or pipe as the input delimiter, paste data, then select **Format CSV**. The output is normalized to LF record separators and is available to copy or download as `csv-formatter.csv`. Quoted CRLF or CR inside cells is normalized to LF as well. A UTF-8 BOM at the beginning of input is ignored.

Example input, available from **Load example**:

~~~csv
name,category,free
JSON Formatter,data,true
UUID Generator,generator,true
~~~

## Parsing, validation, and limits

CSV quoting follows the common strict rules: quotes may enclose a field only when they begin that field, embedded quotes must be doubled, and only a delimiter, line break, or end-of-input may follow a closing quote. Malformed quoting raises an inline error instead of being silently changed. Uneven row widths are accepted and preserved; this formatter does not enforce a table schema. Blank lines and cell whitespace are preserved where represented as records/cells, and empty cells are emitted quoted to avoid dropping a one-cell empty result.

The parser is local and bounded: input is limited to 5,242,880 JavaScript characters, each decoded field to 1,000,000 characters, each row to 1,000 columns, and the file to 100,000 rows. Output is limited to 10,485,760 characters. These are character limits, not byte limits; JavaScript counts UTF-16 code units. The selected delimiter must be one character and cannot be a quote or line break. The logic API also accepts `delimiter: "tab"` / `"\\t"` and `delimiter: "semicolon"`; omitted delimiter defaults to comma. Unknown options are rejected.

## Privacy and safety

Formatting runs in the browser without a network request for the pasted CSV. Normal site-hosting and static-asset requests are outside the tool's transformation and are covered by the site's privacy information. Output preserves cell contents; spreadsheet formula-like values (for example, cells beginning with `=`) are not neutralized. Treat CSV from untrusted sources accordingly when opening it in spreadsheet software.

## Implementation

- [definition.ts](definition.ts): catalog metadata, sample, default delimiter, and `.csv` output type.
- [logic.ts](logic.ts): strict local parser, normalization, validation, and bounds.
- [Tool.tsx](Tool.tsx): delimiter-specific responsive UI with inline errors and copy/download actions.
- Focused tests: [tests/tools/csv-formatter.test.cjs](../../../tests/tools/csv-formatter.test.cjs).

See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md) for repository conventions.
