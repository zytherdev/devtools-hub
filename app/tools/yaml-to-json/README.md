# YAML to JSON Converter

**Status:** Implemented

Convert YAML data to formatted JSON for configuration migration. Unsafe-size integers and recursive aliases are rejected instead of being silently rounded or failing with an opaque serialization error.

## Availability

Available at /yaml-to-json. The connected processor downloads results as .json.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"app:\n  name: DevTools Hub\n  version: 1\nfeatures:\n  - private\n  - fast"
~~~

## Default options

The options panel starts with this JSON; `indent` accepts a whole number from 1 to 8 spaces:

~~~json
{"indent":"2"}
~~~

The converter accepts at most 1,000,000 input characters, 50 YAML aliases, 200 nested levels, and 5,000,000 output characters. Integer values outside JavaScript's safe integer range must be quoted in YAML to preserve them exactly. Decimal scalars use JavaScript number semantics; their precision may be rounded. Non-finite values such as `.inf` and `.nan` are rejected because JSON cannot represent them. A recursive alias cannot be represented in JSON. The parser follows YAML 1.2 behavior, and JSON output does not preserve YAML comments, formatting, or type tags as YAML syntax. [logic.ts](logic.ts) defines validation and these limits; focused tests show representative behavior.

## Processing and privacy

The current transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point and input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/yaml-to-json.test.cjs](../../../tests/tools/yaml-to-json.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
