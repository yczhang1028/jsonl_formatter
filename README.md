# JSONL Formatter

Format, navigate, and preview `.jsonl` / `.ndjson` files in VS Code and Cursor.

Search terms: `JSONL Formatter`, `jsonl`, `ndjson`, `json lines`.

## Features

- Format JSONL documents without breaking one-record-per-line workflows
- Provide `compact` and `pretty` formatting modes
- Show JSONL records in `Outline`, `Breadcrumbs`, and `Go to Symbol in Editor`
- Expand each record as a lightweight JSON tree in `Outline`
- Preview the current record in a dedicated Webview with `JSONL Formatter: Preview Current Record`
- Preserve blank lines and report the first invalid record with its line number

## Why it exists

Regular JSON formatters expect a single JSON root. JSONL stores one JSON value per line, so normal JSON formatting and navigation often feel incomplete or break the file structure.

This extension keeps JSONL machine-friendly while making it easier for humans to read.

## Quick Start

1. Open a `.jsonl` or `.ndjson` file.
2. Run `Format Document`.
3. Use `Outline` or `Ctrl+Shift+O` to jump between records.
4. Run `JSONL Formatter: Preview Current Record` to inspect one record without modifying the file.

## Settings

- `jsonlFormatter.outputMode`: `compact` or `pretty`
- `jsonlFormatter.indentSize`: indentation size used in `pretty` mode

## Example

Input:

```text
{"id":1,"name":"Alice"}
{"id":2,"tags":["a","b"],"active":true}
```

`compact` output:

```text
{"id":1,"name":"Alice"}
{"id":2,"tags":["a","b"],"active":true}
```

`pretty` output:

```text
{
  "id": 1,
  "name": "Alice"
}

{
  "id": 2,
  "tags": [
    "a",
    "b"
  ],
  "active": true
}
```

## Development

```bash
npm install
npm run build
npm run package:vsix
pwsh ./build-and-publish.ps1 -SkipPublish
```

## Release

- Local package: `jsonl-formatter-0.1.0.vsix`
- Open VSX / Marketplace publishing script: `build-and-publish.ps1`
- Token template: `.env.example`
