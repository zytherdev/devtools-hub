# OpenAPI Generator

**Status:** implemented.

Builds an **OpenAPI 3.1.0 JSON** specification locally from API details and endpoint controls. Define server URLs, operation methods and paths, path/query/header/cookie parameters, and response schemas; preview, copy, or download the result as a `.json` file.

## Input example

```json
{
  "title": "Example API",
  "version": "1.0.0",
  "description": "",
  "servers": ["https://api.example.com"],
  "endpoints": [
    {
      "path": "/users",
      "method": "get",
      "summary": "List users",
      "responseDescription": "Success",
      "responseSchema": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": { "type": "integer" },
            "name": { "type": "string" }
          }
        }
      }
    }
  ]
}
```

Each endpoint generates an operation with a `200` response and `application/json` content, using the provided `responseSchema`, except `HEAD`, whose response has no body. `responseSchema` is still required for `HEAD`, but is not emitted. Schemas are carried through to the output; the tool does not infer schemas or fully validate the semantics of the JSON Schema vocabulary. The form offers scalar types for parameter schemas and can override the inferred string type of a path placeholder.

## Fields and validation

- `title` and `version` are required text fields, limited to 128 and 64 characters.
- `description` is optional (up to 2,000 characters); if empty, it is omitted from `info`.
- `servers` must contain 1 to 20 absolute `http://` or `https://` URLs, each up to 2,048 characters. Credentials and `#` fragments are prohibited.
- `endpoints` must contain 1 to 100 items. The method must be `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`, or `TRACE`; methods and paths must not be duplicated.
- `path` can be up to 512 characters, must start with `/`, and cannot include a query (`?`) or fragment (`#`). Simple `{name}` path templates generate required string path parameters automatically; names must be unique within a path. Paths that differ only by template names are rejected because OpenAPI treats them as equivalent. `summary` and `responseDescription` can be up to 256 characters.
- An endpoint may have up to 50 operation parameters, each in `path`, `query`, `header`, or `cookie`. Names must be unique within each location; path parameters must match a path placeholder and be required. Parameter schemas default to `string` when omitted.
- `responseSchema` must be a JSON object with a maximum depth of 16 levels and 20,000 values. `$ref`, `$dynamicRef`, and `$recursiveRef` are rejected.
- The entire input is limited to 100,000 characters; the output to 1 MB. Fields outside the documented format and non-empty options are rejected.

## Limitations and privacy

Processing takes place in the browser and makes no network requests; server URLs are only included in the generated specification and are never accessed. This tool does not read source code, import documents, query servers, or verify that endpoints exist. Each operation receives only a `200` response; there is no configuration for authentication, security, additional error responses, response headers, or alternative content. Schema references are not accepted. The output is an initial specification that should be reviewed before production use.

## Files

- `definition.ts`: metadata, example, empty options, and JSON extension.
- `logic.ts`: limited validation and local generation.
- `Tool.tsx`: composition with `UniversalTool` and slug `openapi-generator`.
- Focused tests: `tests/tools/openapi-generator.test.cjs`.
