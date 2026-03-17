# Project Brief

## Goal

Build a VS Code / Cursor extension that formats `.jsonl` files, because existing JSON formatters typically expect a single JSON document and do not handle line-delimited JSON well.

## Scope

- Provide a formatter for `jsonl` files
- Reformat each non-empty line as pretty JSON
- Preserve line boundaries between records
- Surface useful errors when a line cannot be parsed

## Non-Goals

- Streaming validation for huge files
- Semantic schema validation
- Custom sorting or JSON transformations in the first version
