# PHP ↔ JSON Converter

**Status:** Implemented

Converts a deliberately limited subset of PHP array syntax or PHP serialized scalar/array values into JSON, and converts JSON values into PHP array-literal syntax. The converter parses input as data; it never executes PHP or makes conversion-service network requests.

## Directions and controls

- **PHP → JSON:** accepts standalone `array(...)` or `[...]` literals, or PHP serialized `N`, `b`, `i`, `d`, `s` and `a` values. The format control can select array syntax, serialized data, or automatic detection. Automatic detection recognizes `array(...)`, `[...]`, and otherwise attempts serialized input.
- **JSON → PHP:** accepts JSON strings, numbers, booleans, `null`, arrays and objects. Arrays and objects become PHP `array(...)` expressions; object keys are quoted explicitly. String contents are escaped for PHP double-quoted literals, including dollar signs and control characters.
- Output indentation ranges from compact to eight spaces. Downloads use `.json` for PHP → JSON and `.php` for JSON → PHP.

The catalog sample in [definition.ts](definition.ts) is a PHP array literal. Use the direction control's example button to load the matching sample.

## Supported subset and limitations

This is not a PHP interpreter or a complete PHP parser. PHP input must be one standalone array expression or serialized value: PHP tags, variables, constants, function calls, expressions, references, objects, custom serialized objects, enums, and PHP code are rejected. Quoted strings support literal syntax and PHP's documented escape behavior; variable interpolation in double-quoted input is rejected. PHP array keys must be integer or string literals. Repeated keys in PHP array syntax follow PHP's replacement behavior; duplicate keys in serialized input are rejected.

JSON object keys are strings and duplicate keys are rejected rather than silently discarded. Integer values outside JavaScript's safe integer range, non-finite values, invalid UTF-8 serialized strings, unpaired Unicode surrogates, and JSON/PHP key collisions that would lose data are rejected. PHP numeric-string key coercion and runtime-specific PHP behavior may mean the emitted PHP literal's internal key type differs from the source JSON key, even when its JSON representation is preserved. PHP input that produces JSON object keys with collisions is rejected.

Input is limited to 2,000,000 JavaScript characters, output to 4,000,000 characters, nesting to 64 levels, and parsed values to 100,000 nodes. These bounds apply in both directions. JSON floating-point values use JavaScript number precision; only integer tokens are explicitly checked against the safe-integer range.

## Processing and privacy

Conversion runs locally in the browser. The implementation has no conversion endpoint and does not intentionally upload the input. Standard site hosting and asset requests are covered by the project's privacy page. Do not use this subset as validation of whether arbitrary PHP source is safe to execute.

## Implementation and tests

- [definition.ts](definition.ts): catalog metadata and defaults.
- [logic.ts](logic.ts): bounded parser and converter; no PHP execution.
- [Tool.tsx](Tool.tsx): conversion-specific controls, errors, copy/download actions, and responsive input/output panels.
- Focused tests: [tests/tools/php-json-converter.test.cjs](../../../tests/tools/php-json-converter.test.cjs).

Run `node --test tests/tools/php-json-converter.test.cjs` for the focused suite. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md) for repository conventions.
