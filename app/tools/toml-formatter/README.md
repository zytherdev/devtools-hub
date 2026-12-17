# TOML Formatter

**Status:** Implemented

Format and validate TOML configuration files in the browser.

## Availability

Available at /toml-formatter. The connected processor downloads results as .toml.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"name=\"DevTools Hub\"\nversion=1\n\n[tools]\ncount=5\nprivate=true"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{}
~~~

Defaults are not the complete API contract. [logic.ts](logic.ts) defines accepted keys, validation, and input limits; focused tests show representative behavior.

## Processing, precision, and privacy

The transformation runs in the browser and does not intentionally upload tool input. Standard site hosting and asset requests are described in the project privacy page. Review the logic and tests before using sensitive data.

Input is limited to 1 MiB. The TOML integer range is signed 64-bit; values outside that range are rejected because the current parser can wrap them silently. TOML timestamps/times with fractional seconds more precise than milliseconds are also rejected rather than silently truncated. The serializer may normalize equivalent date-time representations (for example, an explicit UTC offset may be emitted as UTC); use another tool if preserving the original spelling or sub-millisecond precision is required.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed run(input, options) entry point, loss-prevention checks, and input limit.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/toml-formatter.test.cjs](../../../tests/tools/toml-formatter.test.cjs).

Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
