# K8s Secret Decoder

**Status:** Implemented

Decode one YAML document whose `kind` is exactly `Secret`. Values in `data` are strictly validated as canonical base64. Values that decode as UTF-8 text are moved to `stringData`; values containing arbitrary binary bytes remain base64-encoded in `data`. The original `stringData` values take precedence when a key appears in both fields. Other parsed top-level fields, including `metadata`, are retained in the reserialized output.

## Usage and validation

Paste a single YAML document with `kind: Secret` and a `metadata` mapping. `data` and `stringData` are optional mappings of valid Kubernetes Secret keys to strings. Data values must use canonical, correctly padded base64; UTF-8 values become readable `stringData` and non-UTF-8 values are retained in `data` without altering their bytes. Malformed YAML, multiple documents, a non-map `metadata`/`data`/`stringData`, non-string values in those maps, invalid Secret keys, and invalid base64 are rejected.

This is a focused Secret-data decoder, **not a full Kubernetes schema or API-server validator**. It does not check `apiVersion`, required metadata members such as `name`, `type`, or unknown top-level fields; fields other than `data` are retained when supplied. A successful conversion therefore does not guarantee that Kubernetes will accept the resulting manifest.

Input is limited to 500,000 characters. A Secret may contain at most 10,000 total keys across `data` and `stringData`; individual keys are limited to 253 characters and the Kubernetes Secret key character set (`A-Z`, `a-z`, `0-9`, `.`, `_`, `-`). There are no configuration options.

## Privacy and output warning

**Warning: the output contains secrets in plain text. Processing takes place locally in your browser, without sending data over the network.** Treat the output as sensitive credentials, avoid sharing it or saving it in public locations, and clear the fields after using the tool. The content is displayed, copied, and downloaded in plain text at the operator's discretion.

## Files

- [definition.ts](definition.ts): tool metadata, safe example, and YAML output type.
- [logic.ts](logic.ts): bounded YAML parsing and strict local decoding.
- [Tool.tsx](Tool.tsx): focused manifest input/output, decode, copy, download, keyboard shortcut, and secret-handling warning.
- Focused tests: [tests/tools/kubernetes-decoder.test.cjs](../../../tests/tools/kubernetes-decoder.test.cjs).
