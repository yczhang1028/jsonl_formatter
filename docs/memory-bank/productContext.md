# Product Context

## Problem

Many projects use JSON Lines (`jsonl`, `ndjson`) for logs, datasets, and batch APIs. Standard JSON formatters do not work well because they assume one JSON root per file.

## Desired Experience

- Users can open a `.jsonl` file and run Format Document
- Every JSON object line becomes readable and consistently indented
- Blank lines are preserved
- Invalid lines fail fast with the line number included in the error message

## Value

The extension removes manual cleanup work and makes mixed tooling environments more consistent across VS Code and Cursor.
