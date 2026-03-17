# System Patterns

## Extension Shape

- Use a standard VS Code extension entrypoint in `src/extension.ts`
- Register a `DocumentFormattingEditProvider` for the `jsonl` language
- Register a `DocumentSymbolProvider` for outline and breadcrumb navigation
- Register a command for opening the current record as formatted JSON
- Replace the full document with a newly formatted string

## Formatting Pattern

1. Split the document by line endings
2. Preserve empty lines
3. Parse each non-empty line with `JSON.parse`
4. Re-serialize with `JSON.stringify(value, null, tabSize)`
5. Join records using the document's existing end-of-line style

## Error Handling

- Stop formatting on the first invalid JSONL record
- Report the 1-based line number
- Show the parsing error message from the runtime when possible

## Navigation Pattern

1. Parse the full document as a sequence of JSON values
2. Create one document symbol per record
3. Use common keys like `name`, `title`, `type`, `event`, and `id` for readable labels
4. Build nested child symbols for object fields and array items so Outline can act like a lightweight JSON tree
5. Fall back to line-based symbols when the document cannot be fully parsed

## Preview Pattern

1. Keep the underlying JSONL file in standard one-record-per-line form
2. Let users place the cursor on a record line
3. Parse only that current line as JSON
4. Open a side-by-side pretty JSON preview in a dedicated Webview
