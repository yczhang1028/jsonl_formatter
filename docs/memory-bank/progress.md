# Progress

## 2026-03-17

- Initialized `docs/` and memory-bank structure
- Captured project goal, product context, architecture, and technical constraints
- Scaffolded a TypeScript VS Code/Cursor extension project
- Registered a `jsonl` language for `.jsonl` and `.ndjson`
- Implemented document formatting with `compact` and `pretty` output modes
- Added README usage and development instructions
- Verified the project with `npm run compile`
- Ran a formatter smoke test against the compiled output
- Packaged an installable `jsonl-formatter-0.0.1.vsix`
- Added `DocumentSymbolProvider` support for Outline, Breadcrumbs, and symbol-based navigation
- Added a command to preview the current JSONL record as pretty JSON in a dedicated Webview
- Repackaged the extension as `jsonl-formatter-0.0.2.vsix`
- Upgraded Outline symbols to a nested JSON tree for browsing object fields and array items
- Added a compact fake sample file `example-small.jsonl` for screenshots and quick demos
- Fixed formatter behavior that could append an extra blank line after formatting
- Prepared release assets for `0.1.0`, including icon, changelog, license, and publish tooling
- Verified `0.1.0` packaging through `build-and-publish.ps1 -SkipPublish`
