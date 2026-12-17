# Lorem Ipsum Generator

**Status:** Implemented

Generates deterministic filler text, with no input, suitable for prototypes, layouts, and mockups.

## Options

~~~json
{"paragraphs":"3","sentencesPerParagraph":"3","wordsPerSentence":"12","format":"paragraphs"}
~~~

- `paragraphs`: from 1 to 50.
- `sentencesPerParagraph`: from 1 to 20.
- `wordsPerSentence`: from 3 to 50.
- `format`: `paragraphs` (separates blocks with a blank line) or `single` (one continuous block).

Each sentence ends with a period. The word list repeats predictably, so do not use the generated text as real editorial content. At the current maximum settings (50 paragraphs, 20 sentences per paragraph, 50 words per sentence), the generated result is 331,481 characters in `paragraphs` format; `single` is shorter because it omits paragraph breaks.

## Limits and privacy

The input text must be empty. The implementation has a 500,000-character safety limit; with the current option bounds and vocabulary, the largest accepted result is 331,481 characters. All processing is local and deterministic, with no network calls.

## Contribution files

- [definition.ts](definition.ts): metadata and default options.
- [logic.ts](logic.ts): generation and limit validation.
- [Tool.tsx](Tool.tsx): shared `UniversalTool` interface.
- Tests: [tests/tools/lorem-ipsum.test.cjs](../../../tests/tools/lorem-ipsum.test.cjs).
