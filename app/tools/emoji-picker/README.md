# Emoji Picker

**Status:** Implemented

Search a curated local emoji catalog by category or keyword, then copy an emoji to the clipboard.

## Availability and coverage

The picker includes a bounded set of common emoji across nine groups: smileys, people, animals, food, travel, activities, objects, symbols, and flags. It is not a complete Unicode emoji catalog and does not claim exhaustive coverage of family, profession, or regional-flag variants. A six-choice skin-tone control applies Unicode modifier sequences to selected compatible people emoji; unsupported emoji remain unchanged. Names and keywords are hand-curated for everyday search terms.

The page filters as you type, category and skin-tone buttons are keyboard-accessible and expose their selected state, and each result has a descriptive accessible name that reflects its displayed variant. The page also states the catalog's exact size and coverage limits, so the curated subset is not mistaken for the full Unicode emoji set. Selecting a result announces when copying is in progress, temporarily disables the result buttons to avoid competing clipboard writes, then announces success or an error. Clipboard access can be unavailable in an insecure browser context or denied by browser permissions; there is no fallback that sends data elsewhere.

## Example input

The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:

~~~json
"smile"
~~~

## Default options

The options panel starts with this JSON:

~~~json
{}
~~~

The runner accepts a search string up to 80 characters and the optional string options `category` (`all`, `smileys`, `people`, `animals`, `food`, `travel`, `activities`, `objects`, `symbols`, or `flags`), `limit` (an integer from 1 to 100), and `skinTone` (`default`, `light`, `medium-light`, `medium`, `medium-dark`, or `dark`). It returns matching curated entries as JSON, applying the selected modifier only to supported emoji bases. Unknown options and invalid values are rejected; result processing is capped at 100 entries.

## Processing and privacy

Searching and category filtering use only the in-memory catalog in [logic.ts](logic.ts). Copying uses the browser clipboard API after a user action. The tool makes no network or external requests and adds no dependencies.

## Contribution files

- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): curated catalog, bounded search, validation, and typed `run(input, options)` entry point.
- [Tool.tsx](Tool.tsx): accessible client-side picker connected through the tool component registry.
- Focused tests: [tests/tools/emoji-picker.test.cjs](../../../tests/tools/emoji-picker.test.cjs).

Before submitting changes, run `npm run check`. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
