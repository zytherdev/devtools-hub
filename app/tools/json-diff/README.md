# JSON Comparator

**Status:** Implemented

Compares two JSON structures locally and presents each addition, removal, or replacement as a visual card with its path and previous/new value.

## Usage

The input must be a JSON object with exactly the properties `before` and `after`:

~~~json
{
  "before": { "name": "Ada", "role": "engineer" },
  "after": { "name": "Grace", "active": true }
}
~~~

The result is an array of explicit operations: `add` and `remove` records include the value at the path, while `replace` records include both `before` and `after`. Paths use JSON Pointer syntax; `/` and `~` in property names are escaped as `~1` and `~0`. Arrays of the same size are compared by index; arrays of different sizes appear as one replacement at the array path. Equal values produce an empty array. `-0` and `0` are treated as equal because JSON serialization cannot preserve their distinction. Copy controls are available for each path, each operation, and the complete result.

## Limits and privacy

The input is limited to 1,000,000 characters, both input values together may contain at most 100,000 nodes and 50 levels of depth, and the output cannot exceed 4,000,000 characters. These structure limits are checked even for added or removed subtrees. Options are not accepted. No data is sent over the network.

## Contribution files

- [definition.ts](definition.ts): metadata and comparison example.
- [logic.ts](logic.ts): parser, structural comparison, and validations.
- [Tool.tsx](Tool.tsx): responsive two-editor interface and accessible path-by-path result cards.
- Tests: [tests/tools/json-diff.test.cjs](../../../tests/tools/json-diff.test.cjs).
