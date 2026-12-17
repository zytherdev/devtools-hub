# YAML Formatter

**Status:** Implemented

Format and validate YAML data, with optional recursive key sorting.

## Availability

Available at `/yaml-formatter`. The connected processor downloads results as `.yaml`.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its YAML content is:

~~~yaml
name: DevTools Hub
version: 1
tools:
  - formatter
  - converter
private: true
~~~

## Options and validation

- `indent`: a whole number from 1 through 8 spaces; defaults to 2.
- `sortKeys`: the string `true` or `false`; when enabled, mapping keys are sorted recursively using a locale-independent order.
- Empty input, duplicate mapping keys, and input containing more than one YAML document are rejected.
- Input is limited to 1,000,000 JavaScript string characters. Alias expansion is capped at 100 references to guard against excessive expansion. There is no separate output-size cap.

Parser diagnostics include the YAML parser's location details where available. YAML syntax and representation support follows the installed `yaml` library; this tool is not a schema validator and does not check application-specific configuration rules.

## Processing and privacy

Parsing, validation, sorting, and serialization run in the browser through this tool's processor. The tool logic does not send the YAML input to an external service. The page still loads through the site's normal hosting and may request standard site assets; see the project privacy page for site-level details.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): parsing, validation, alias and input limits, sorting, and serialization.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- Focused tests: [tests/tools/yaml-formatter.test.cjs](../../../tests/tools/yaml-formatter.test.cjs).

Before submitting changes, run `node --test tests/tools/yaml-formatter.test.cjs` and `npm run check`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
