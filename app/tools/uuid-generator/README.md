# UUID Generator

**Status:** Implemented

Generates cryptographically secure UUID v4 or v7 identifiers locally. UUID v4 is random and does not contain a timestamp; UUID v7 places the current Unix timestamp in its most significant 48 bits, making generated identifiers time-ordered. Results appear one per line and can be copied individually or as a batch.

## Options

The dedicated interface provides controls for the UUID version, quantity (1–1000), uppercase/lowercase output, and hyphenated/compact formatting. The underlying runner accepts an options object:

~~~json
{ "version": "4", "count": "1", "uppercase": "false", "hyphens": "true" }
~~~

- `version`: `"4"` or `"7"` (default: `"4"`).
- `count`: integer string between `"1"` and `"1000"` (default: `"1"`).
- `uppercase`: `"true"` or `"false"` (default: `"false"`).
- `hyphens`: `"true"` or `"false"` (default: `"true"`).

No input text is needed. UUID v1, v3, v5, v6, and v8 are not supported. The `namespace` and `name` options are rejected because they apply to version v5; they are not silently ignored. Counts above 1000, invalid option keys, and malformed options produce an error.

## Security and privacy

Random UUID bits are obtained exclusively through the environment’s `Web Crypto getRandomValues` API; standardized version and variant bits are then set. UUID v7 also includes the current millisecond Unix timestamp as defined by RFC 9562. If Web Crypto is unavailable or fails, generation stops with an error; there is no `Math.random`-based fallback. No generated data is sent over the network. The tool makes no external requests.

UUIDs are designed to provide high collision resistance, not to serve as authentication secrets or replace access-control tokens.

## Contribution files

- [definition.ts](definition.ts): catalog metadata and default options.
- [logic.ts](logic.ts): bounded UUID v4/v7 generation, formatting, and options validation.
- [Tool.tsx](Tool.tsx): dedicated version/format controls and copyable result list.
- Specific tests: [tests/tools/uuid-generator.test.cjs](../../../tests/tools/uuid-generator.test.cjs).
