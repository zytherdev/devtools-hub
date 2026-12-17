# Number base converter

**Status:** Implemented

Converts signed integers and fractions between any base from 2 to 36, using BigInt rational arithmetic to avoid floating-point precision loss.

## Options

~~~json
{"fromBase":"10","toBase":"16"}
~~~

`fromBase` and `toBase` are integers from 2 to 36. Accepted digits are `0–9` and `a–z` (case-insensitive on input); output uses lowercase letters. The `+` or `-` sign is allowed, and a period introduces a fractional part. Prefixes such as `0x` are not interpreted: explicitly set the base. A repeating fractional expansion is shown to 128 digits and ends with an ellipsis.

Examples: input `255` in base 10 produces `ff` in base 16; `0.625` in base 10 produces `0.101` in base 2.

## Limits and privacy

Up to 1,000 input characters. The calculation is local, exact, and network-free.

## Contribution files

- [definition.ts](definition.ts): metadata and default bases.
- [logic.ts](logic.ts): digit parser and exact BigInt rational conversion.
- [Tool.tsx](Tool.tsx): purpose-built live converter interface.
- Tests: [tests/tools/number-base-converter.test.cjs](../../../tests/tools/number-base-converter.test.cjs).
