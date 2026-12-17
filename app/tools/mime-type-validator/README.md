# MIME Type Validator

**Status:** Implemented

Select a local file to inspect its header bytes and compare a recognized signature with the file extension and the MIME type reported by the browser. The UI reads at most the first 8 KiB using the browser File API; it does not upload or persist the file.

## What the result means

The local signature matcher recognizes common formats including PNG, GIF, JPEG, WebP, BMP, ICO, PDF, gzip, ZIP, RAR, 7z, WebAssembly, and Ogg. It distinguishes format signatures from container signatures: for example, a ZIP signature does not identify whether the container is an EPUB or an Office document. The extension reference is curated, not a complete IANA registry, and reports multiple associations when an extension is ambiguous (for example, `.xml`).

A recognized header is only a hint. This tool does not parse the entire file, verify that it is well-formed, scan for malware, or establish that it is safe. A format not covered by the signature table is shown as unrecognized, not declared invalid. Browser-reported types and extensions can both be missing or misleading.

## Local API

`logic.ts` exports `inspectBytes(fileName, browserMimeType, bytes, fileSize?)`, a pure helper that inspects already-read header bytes and returns the signature, extension candidates, browser-type comparison, and warning text. It reads no files and makes no network requests.

For existing callers, `run(input, options)` remains available for MIME syntax validation and curated local lookups. `lookup` and `validate` modes and the `auto`, `mime`, and `extension` targets are retained. Extension results now include `mimeTypes` and `ambiguous` in addition to the original preferred `mimeType` field.

## Limits and privacy

Only the first 8 KiB are inspected by the UI regardless of the selected file's total size. File bytes remain in the browser and are not intentionally transmitted, logged, or saved. Normal site assets and hosting requests still occur.

## Contribution Files

- [definition.ts](definition.ts): catalog metadata.
- [logic.ts](logic.ts): local signature matcher, curated MIME associations, and compatibility API.
- [Tool.tsx](Tool.tsx): file selection and inspection results UI.
- Specific tests: [tests/tools/mime-type-validator.test.cjs](../../../tests/tools/mime-type-validator.test.cjs).
