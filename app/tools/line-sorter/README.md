# Line Sorter

**Status:** Implemented

Sorts text line by line alphabetically, naturally, numerically, by length, or reverses the sequence. The dedicated interface includes controls to remove duplicates, trim whitespace, or ignore empty lines.

## Options

~~~json
{"order":"alphabetical-asc","unique":"false","trimWhitespace":"false","ignoreEmpty":"false"}
~~~

- `order`: `alphabetical-asc`/`alphabetical-desc`, `natural-asc`/`natural-desc`, `numeric-asc`/`numeric-desc`, `length-asc`/`length-desc`, or `reverse`.
- `unique`: keeps only the first exact occurrence of each line.
- `trimWhitespace`: removes leading and trailing whitespace before sorting.
- `ignoreEmpty`: discards empty lines.

Alphabetical and natural sorting are locale-aware, case-insensitive, and stable. Natural sorting compares digit runs by numeric value, so `file2` precedes `file10`. Length sorting counts Unicode code points and preserves input order for equal lengths. Numeric sorting compares signed decimal notation exactly (without floating-point rounding); decimal-only lines sort ahead of non-numeric lines, which are then naturally ordered. Exponent notation such as `1e3` is treated as text. CRLF line breaks are normalized to LF; a final line break is not considered an extra line.

## Limits and privacy

Input is limited to 1,000,000 characters and 100,000 lines. No network calls are made.

## Contribution files

- [definition.ts](definition.ts): metadata and default options.
- [logic.ts](logic.ts): sorting and validation of lines/options.
- [Tool.tsx](Tool.tsx): dedicated accessible controls and input/output workflow.
- Tests: [tests/tools/line-sorter.test.cjs](../../../tests/tools/line-sorter.test.cjs).
