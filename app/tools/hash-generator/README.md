# Hash Generator
**Status:** Implemented
Generate SHA-256, SHA-384, and SHA-512 hashes from text together with browser Web Crypto. The page shows a live UTF-8 byte count and provides individual or combined copy actions.
## Availability
Available at /hash-generator. Copy each digest separately or copy all three together.
## Example input
The catalog sample is stored in [definition.ts](definition.ts) and can be loaded from the tool page. Its JSON representation is:
~~~json
"The quick brown fox jumps over the lazy dog"
~~~
## Default options
The logic entry point defaults to this option when called directly:
~~~json
{
  "algorithm": "SHA-256"
}
~~~
The `run(input, options)` logic entry point accepts `algorithm` as `SHA-256`, `SHA-384`, or `SHA-512`. The page instead generates all three algorithms in one action. Results are lowercase hexadecimal digests. The UTF-8 encoded input limit is 1 MiB; empty text is valid.
## Processing and privacy
Hashing uses the browser's Web Crypto `SubtleCrypto.digest` API. The submitted text is encoded as UTF-8 and processed locally; input is not intentionally uploaded. Spaces, line breaks, and other characters are significant, and Unicode text is not normalized before hashing, so visually equivalent strings can produce different digests. This tool hashes text only, not the raw bytes of files. It requires browser Web Crypto, which is available in secure browser contexts. MD5 is not offered. These hashes are not keyed message authentication codes and do not make weak passwords safe to store; use a password-hashing scheme designed for that purpose instead.
## Contribution files
- [definition.ts](definition.ts): metadata, category, status, sample input, defaults, and output extension.
- [logic.ts](logic.ts): typed asynchronous `run(input, options)` and `runAll(input)` entry points, plus input validation.
- [Tool.tsx](Tool.tsx): UI entry connected through [componentRegistry](../componentRegistry.ts).
- lib/: helpers private to this tool, when needed.
- Focused tests: [tests/tools/hash-generator.test.cjs](../../../tests/tools/hash-generator.test.cjs).
Before submitting changes, run npm run check. See [Adding a tool](../../../docs/adding-a-tool.md) and [Architecture](../../../docs/architecture.md).
