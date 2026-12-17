# JSON Schema Generator

**Status:** Implemented

Infer a JSON Schema from sample JSON, or validate JSON data against a supplied JSON Schema. Validation supports Draft 7 and Draft 2020-12, including common formats such as `date-time`, `email`, and `uri`.

## Generate a schema

Paste one JSON value, select **Generate**, and choose the schema draft and inference options. Generation supports observed required properties (or none), `additionalProperties`, a title, and indentation. Arrays with mixed item types receive an `anyOf` schema. This is structural inference from one sample, not a guarantee that all future data follows the inferred schema.

## Validate data

Select **Validate**, provide JSON data and a JSON Schema, then choose the draft when the schema does not declare `$schema`. If `$schema` is present, Draft 7 or 2020-12 is selected from that declaration. Results are JSON with a `valid` boolean and, on failure, the first validation error with its instance and schema paths.

Validation example — input data:

~~~json
{"name":"Ada","active":true}
~~~

JSON Schema:

~~~json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["name", "active"],
  "properties": {
    "name": {"type": "string"},
    "active": {"type": "boolean"}
  },
  "additionalProperties": false
}
~~~

## Limits, privacy, and security

The input is limited to 1 MB; schemas are limited to 250 KB. Both are checked for a maximum depth of 100 and 100,000 nodes. Validation runs locally in the browser using Ajv and `ajv-formats`; no input or schema is uploaded. External `$ref` schemas are not downloaded or resolved from the network. To avoid validating rounded approximations, validation rejects JSON number tokens JavaScript would change while parsing (for example, unsafe large integers, overflow/underflow, and negative zero); revise those values before validating. Use schemas you trust: JSON Schema regular-expression patterns are executable validation expressions and may consume significant local CPU.

## Files

- [definition.ts](definition.ts): tool metadata and defaults.
- [logic.ts](logic.ts): bounded inference and Draft 7/2020-12 validation.
- [Tool.tsx](Tool.tsx): dedicated generate/validate interface.
- Focused tests: [tests/tools/json-schema-generator.test.cjs](../../../tests/tools/json-schema-generator.test.cjs).
