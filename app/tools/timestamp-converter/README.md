# Timestamp Converter

**Status:** Implemented

Converts timezone-aware ISO-8601 dates and Unix timestamps in either direction. It is independent of the machine’s local time zone and supports seconds, milliseconds, microseconds, and nanoseconds.

## Conversion behavior

For ISO to epoch, use an explicit time zone (`Z` or an offset such as `-03:00`). Fractional seconds may contain 1 to 9 digits and are preserved in the result. For epoch to ISO, choose the unit of the whole-number input. Both negative timestamps and pre-epoch dates are supported.

The JSON result contains a normalized UTC ISO date, Unix seconds and milliseconds as numbers for compatibility, plus exact microsecond and nanosecond values as strings. Values outside JavaScript `Date`’s ±8.64e15-millisecond range are rejected.

## Examples

~~~json
{"mode":"iso-to-epoch"}
~~~

Input: `2026-01-01T12:30:00.123456789-03:00`

~~~json
{"mode":"epoch-to-iso","unit":"nanoseconds"}
~~~

Input: `1767225600123456789`

`unit` may be `seconds`, `milliseconds`, `microseconds`, or `nanoseconds`. The UI exposes the direction and input-unit controls directly and provides copy buttons for each converted value.

## Limits and privacy

Input of 1 to 100 characters. The converter does not query a clock or external service; the result depends only on the provided value. Its browser interface processes conversions locally.

## Contribution files

- [definition.ts](definition.ts): metadata and default mode.
- [logic.ts](logic.ts): strict ISO parser, precision-safe epoch conversion, and calendar validation.
- [Tool.tsx](Tool.tsx): dedicated conversion UI.
- Tests: [tests/tools/timestamp-converter.test.cjs](../../../tests/tools/timestamp-converter.test.cjs).
