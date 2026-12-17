# Sitemap Generator

**Status:** Implemented

Generates an XML sitemap from website URLs, one per line. Every URL must use HTTP(S) and the same host. Duplicate entries are normalized and removed. The result follows the standard sitemap namespace and can be copied or downloaded as an `.xml` file.

## Usage and options

Each URL must be absolute and use `http` or `https`. URLs with credentials or fragments are rejected, and every entry must belong to one host. Duplicate entries are normalized and removed. The normalized URL in each `<loc>` must be shorter than 2,048 characters (maximum 2,047).

Default options:

~~~json
{"changeFrequency":"","priority":"","lastModified":""}
~~~

- `changeFrequency`: `always`, `hourly`, `daily`, `weekly`, `monthly`, `yearly`, `never`, or empty to omit the tag.
- `priority`: decimal number from `0.0` to `1.0` (up to two decimal places), or empty to omit the tag.
- `lastModified`: valid date in `YYYY-MM-DD` format, or empty to omit the tag.

Optional values are applied to each URL. Metadata fields are omitted by default: set `lastModified` only when it reflects a real significant page update; Google ignores `priority` and `changefreq`. Special characters in locations are escaped in XML. Make sure all URLs represent canonical pages that you want to make available to search engines.

## Limits and privacy

Up to 50,000 unique URLs and 5,000,000 input characters are accepted; each normalized URL is limited to 2,047 characters and output to 10,000,000 characters. Processing is local, without querying or sending URLs to external services.

## Contribution files

- [definition.ts](definition.ts): metadata, options, and input example.
- [logic.ts](logic.ts): validation, normalization, and XML serialization.
- [Tool.tsx](Tool.tsx): sitemap-specific URL, metadata, preview, copy, and download interface.
- Tests: [tests/tools/sitemap-generator.test.cjs](../../../tests/tools/sitemap-generator.test.cjs).
