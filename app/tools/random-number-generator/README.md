# Random number generator

**Status:** Implemented

Generates integers in a configurable inclusive range, with an option to prevent repeats. The tool has dedicated minimum, maximum, count, and uniqueness controls; each result appears on a separate line and can be copied or downloaded as a text file.

## Options

The browser interface exposes these fields directly. The processing contract also accepts this options object:

~~~json
{"min":"1","max":"100","count":"10","unique":"false"}
~~~

- `min` and `max`: inclusive limits, which must be JavaScript safe integers; `min` cannot be greater than `max`.
- `count`: number of results, from 1 to 1,000.
- `unique`: `true` for sampling without repeats, or `false` (default) to allow repeats. The requested count cannot exceed the number of available values when `unique` is `true`.

## Security and privacy

Values are generated using `Web Crypto getRandomValues` and rejection sampling to avoid modulo bias. If Web Crypto is unavailable or fails, generation stops; there is no fallback to `Math.random`. Processing happens locally, with no network request or application storage for generated values. The browser clipboard and downloaded file are used only when the user explicitly requests those actions.

## Limits

The range accepts any JavaScript safe integer as a limit (from `-9007199254740991` through `9007199254740991`), and a single run generates up to 1,000 values. The tool does not accept a seed or input text. A range with identical minimum and maximum always returns that sole possible value and requires no random bytes. This general-purpose number generator is not a key-generation facility; do not use its output as cryptographic keys or protocol-specific secrets.

## Contribution files

- [definition.ts](definition.ts): metadata and default values.
- [logic.ts](logic.ts): range validation and secure sampling.
- [Tool.tsx](Tool.tsx): dedicated range/count form, accessible feedback, and local copy/download actions.
- Tests: [tests/tools/random-number-generator.test.cjs](../../../tests/tools/random-number-generator.test.cjs).
