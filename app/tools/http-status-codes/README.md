# HTTP Status Codes

**Status:** Implemented

Search a curated offline snapshot of HTTP Status Code Registry entries, descriptions, and response categories. Results are available directly in the tool page or as formatted JSON through the local `run(input, options)` entry point.

## Curated coverage

The catalog includes 64 curated entries from the [IANA HTTP Status Code Registry](https://www.iana.org/assignments/http-status-codes), last updated 2026-12-08, grouped by their leading digit: informational (1xx), successful (2xx), redirection (3xx), client error (4xx), and server error (5xx). It covers registered codes defined by HTTP semantics and related standards, including WebDAV and early hints. This is not an exhaustive or live registry: unassigned values, vendor-specific codes, and extension-only codes are excluded. Reserved/unused (306 and 418), deprecated (305), temporary (104; current registration expires 2027-11-13), and obsolete (510) entries are labeled in the catalog.

Descriptions are concise reference summaries, not normative protocol guidance. Category metadata follows the first digit of each status code.

## Lookup contract

- `input` must be a non-empty string no longer than 100 JavaScript string units (including surrounding whitespace) and may not contain control characters anywhere, including at its edges. Leading/trailing whitespace is trimmed only after these checks.
- A three-digit numeric query must be between 100 and 599. A valid numeric query performs an exact lookup; a code not in the curated list returns no matches.
- Other queries search case-insensitively across code, title, description, category label, and category key.
- The only supported option is `category`, with one of `all`, `1xx`, `2xx`, `3xx`, `4xx`, or `5xx`. It defaults to `all`; unknown options and values are rejected.
- Results are returned as JSON containing the normalized query, selected category, total count, and matching entries. Search is bounded by the 100-character query limit and the fixed local catalog.

The page supports the same code/text search and category filter. An empty search displays the selected category; invalid input is explained inline and the error is associated with the search field for assistive technology.

## Example input and defaults

The catalog sample is stored in [definition.ts](definition.ts):

~~~text
404
~~~

Default options:

~~~json
{"category":"all"}
~~~

## Processing and privacy

All lookups use the curated data embedded in [logic.ts](logic.ts). The tool makes no network requests and does not fetch remote references. No input is transmitted or persisted by this tool.

## Contribution files

- [definition.ts](definition.ts): implemented tool metadata, sample input, and defaults.
- [logic.ts](logic.ts): curated data, strict validation, local search, and JSON output.
- [Tool.tsx](Tool.tsx): searchable local reference using the shared `ToolPanel` design system and the standard dynamic tool route.
- Focused native Node tests: [tests/tools/http-status-codes.test.cjs](../../../tests/tools/http-status-codes.test.cjs).
