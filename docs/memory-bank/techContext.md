# Tech Context

## Stack

- TypeScript
- VS Code Extension API
- Node.js tooling through npm

## Expected Files

- `package.json`: extension metadata and contributions
- `tsconfig.json`: TypeScript compiler configuration
- `src/extension.ts`: activation and formatter registration
- `build-and-publish.ps1`: packaging and publishing helper for release
- `CHANGELOG.md`: release notes
- `LICENSE`: distribution license

## Constraints

- Keep the first version dependency-light
- Make the extension work in both VS Code and Cursor
- Prefer built-in JSON parsing over external formatter libraries for the core flow
