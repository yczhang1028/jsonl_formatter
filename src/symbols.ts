import * as vscode from 'vscode';

const MAX_PREVIEW_LENGTH = 48;
const MAX_ARRAY_CHILDREN = 50;
const MAX_OBJECT_CHILDREN = 50;
const MAX_SYMBOL_DEPTH = 6;
const SUMMARY_KEYS = ['name', 'title', 'type', 'event', 'id', 'key', 'status'] as const;
const NUMBER_PATTERN = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/;

interface ParsedRecord {
  end: number;
  start: number;
  value: unknown;
}

export function provideJsonlDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
  const text = document.getText();

  try {
    const records = extractJsonRecords(text);
    return records.map((record, index) => createRecordSymbol(document, record, index));
  } catch {
    return buildFallbackSymbols(document);
  }
}

function createRecordSymbol(
  document: vscode.TextDocument,
  record: ParsedRecord,
  index: number
): vscode.DocumentSymbol {
  const start = document.positionAt(record.start);
  const end = document.positionAt(record.end);
  const range = new vscode.Range(start, end);
  const selectionRange = new vscode.Range(start, start);
  const symbol = new vscode.DocumentSymbol(
    buildRecordName(record.value, index + 1),
    `Line ${start.line + 1}`,
    getSymbolKind(record.value),
    range,
    selectionRange
  );

  symbol.children = createChildSymbols(record.value, range, selectionRange, 0);

  return symbol;
}

function createChildSymbols(
  value: unknown,
  range: vscode.Range,
  selectionRange: vscode.Range,
  depth: number
): vscode.DocumentSymbol[] {
  if (depth >= MAX_SYMBOL_DEPTH) {
    return [];
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value);
    const visibleEntries = entries.slice(0, MAX_OBJECT_CHILDREN).map(([key, childValue]) =>
      createValueSymbol(key, childValue, range, selectionRange, depth + 1)
    );

    if (entries.length > MAX_OBJECT_CHILDREN) {
      visibleEntries.push(
        createOverflowSymbol(`${entries.length - MAX_OBJECT_CHILDREN} more keys`, range, selectionRange)
      );
    }

    return visibleEntries;
  }

  if (Array.isArray(value)) {
    const visibleItems = value.slice(0, MAX_ARRAY_CHILDREN).map((item, index) =>
      createValueSymbol(`[${index}]`, item, range, selectionRange, depth + 1)
    );

    if (value.length > MAX_ARRAY_CHILDREN) {
      visibleItems.push(
        createOverflowSymbol(`${value.length - MAX_ARRAY_CHILDREN} more items`, range, selectionRange)
      );
    }

    return visibleItems;
  }

  return [];
}

function createValueSymbol(
  name: string,
  value: unknown,
  range: vscode.Range,
  selectionRange: vscode.Range,
  depth: number
): vscode.DocumentSymbol {
  const symbol = new vscode.DocumentSymbol(
    name,
    buildNodeDetail(value),
    getSymbolKind(value),
    range,
    selectionRange
  );

  symbol.children = createChildSymbols(value, range, selectionRange, depth);
  return symbol;
}

function createOverflowSymbol(
  detail: string,
  range: vscode.Range,
  selectionRange: vscode.Range
): vscode.DocumentSymbol {
  return new vscode.DocumentSymbol('...', detail, vscode.SymbolKind.Variable, range, selectionRange);
}

function buildRecordName(value: unknown, recordNumber: number): string {
  const summary = getRecordSummary(value);
  return summary ? `Record ${recordNumber}: ${summary}` : `Record ${recordNumber}`;
}

function getRecordSummary(value: unknown): string | undefined {
  if (isPlainObject(value)) {
    for (const key of SUMMARY_KEYS) {
      const candidate = value[key];
      if (candidate !== undefined) {
        return `${key}=${formatSummaryValue(candidate)}`;
      }
    }

    const keys = Object.keys(value);
    if (keys.length > 0) {
      return `{${keys.slice(0, 3).join(', ')}}`;
    }
  }

  if (Array.isArray(value)) {
    return `[${value.length} items]`;
  }

  return formatSummaryValue(value);
}

function formatSummaryValue(value: unknown): string {
  if (typeof value === 'string') {
    return `"${truncate(value)}"`;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.length}]`;
  }

  if (isPlainObject(value)) {
    return '{...}';
  }

  return 'value';
}

function buildNodeDetail(value: unknown): string {
  if (Array.isArray(value)) {
    return `${value.length} items`;
  }

  if (isPlainObject(value)) {
    return `${Object.keys(value).length} keys`;
  }

  return formatSummaryValue(value);
}

function getSymbolKind(value: unknown): vscode.SymbolKind {
  if (Array.isArray(value)) {
    return vscode.SymbolKind.Array;
  }

  if (isPlainObject(value)) {
    return vscode.SymbolKind.Object;
  }

  switch (typeof value) {
    case 'string':
      return vscode.SymbolKind.String;
    case 'number':
      return vscode.SymbolKind.Number;
    case 'boolean':
      return vscode.SymbolKind.Boolean;
    default:
      return value === null ? vscode.SymbolKind.Null : vscode.SymbolKind.Variable;
  }
}

function buildFallbackSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
  const symbols: vscode.DocumentSymbol[] = [];

  for (let lineIndex = 0; lineIndex < document.lineCount; lineIndex += 1) {
    const line = document.lineAt(lineIndex);
    const text = line.text.trim();

    if (text.length === 0) {
      continue;
    }

    const name = `Line ${lineIndex + 1}: ${truncate(text)}`;
    symbols.push(
      new vscode.DocumentSymbol(
        name,
        'Unparsed record',
        vscode.SymbolKind.String,
        line.range,
        line.range
      )
    );
  }

  return symbols;
}

function extractJsonRecords(text: string): ParsedRecord[] {
  const records: ParsedRecord[] = [];
  let index = 0;

  while (index < text.length) {
    index = skipWhitespace(text, index);
    if (index >= text.length) {
      break;
    }

    const end = findValueEnd(text, index);
    const raw = text.slice(index, end);
    records.push({
      start: index,
      end,
      value: JSON.parse(raw) as unknown
    });
    index = end;
  }

  return records;
}

function skipWhitespace(text: string, index: number): number {
  while (index < text.length && /\s/.test(text[index] ?? '')) {
    index += 1;
  }

  return index;
}

function findValueEnd(text: string, start: number): number {
  const first = text[start];

  if (first === '{' || first === '[') {
    return findBracketedEnd(text, start);
  }

  if (first === '"') {
    return findStringEnd(text, start);
  }

  if (text.startsWith('true', start)) {
    return start + 4;
  }

  if (text.startsWith('false', start)) {
    return start + 5;
  }

  if (text.startsWith('null', start)) {
    return start + 4;
  }

  const numberMatch = NUMBER_PATTERN.exec(text.slice(start));
  if (numberMatch) {
    return start + numberMatch[0].length;
  }

  throw new Error(`Unable to parse JSON value at offset ${start}`);
}

function findBracketedEnd(text: string, start: number): number {
  const stack: string[] = [text[start] ?? ''];
  let escaped = false;
  let inString = false;

  for (let index = start + 1; index < text.length; index += 1) {
    const character = text[index] ?? '';

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }

      if (character === '\\') {
        escaped = true;
        continue;
      }

      if (character === '"') {
        inString = false;
      }

      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === '{' || character === '[') {
      stack.push(character);
      continue;
    }

    if (character === '}' || character === ']') {
      const open = stack.pop();
      if (!isMatchingPair(open, character)) {
        throw new Error(`Mismatched JSON structure at offset ${index}`);
      }

      if (stack.length === 0) {
        return index + 1;
      }
    }
  }

  throw new Error(`Unterminated JSON structure at offset ${start}`);
}

function findStringEnd(text: string, start: number): number {
  let escaped = false;

  for (let index = start + 1; index < text.length; index += 1) {
    const character = text[index] ?? '';

    if (escaped) {
      escaped = false;
      continue;
    }

    if (character === '\\') {
      escaped = true;
      continue;
    }

    if (character === '"') {
      return index + 1;
    }
  }

  throw new Error(`Unterminated JSON string at offset ${start}`);
}

function isMatchingPair(open: string | undefined, close: string): boolean {
  return (open === '{' && close === '}') || (open === '[' && close === ']');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function truncate(value: string): string {
  if (value.length <= MAX_PREVIEW_LENGTH) {
    return value;
  }

  return `${value.slice(0, MAX_PREVIEW_LENGTH - 1)}...`;
}
