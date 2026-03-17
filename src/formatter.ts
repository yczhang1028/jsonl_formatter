export type JsonlOutputMode = 'compact' | 'pretty';

export interface FormatJsonlOptions {
  eol: string;
  indentSize: number;
  outputMode: JsonlOutputMode;
}

interface LineResult {
  isBlank: boolean;
  text: string;
}

const LINE_ENDING_PATTERN = /\r\n|\n|\r/;
const TRAILING_LINE_ENDING_PATTERN = /(?:\r\n|\n|\r)$/;

export function formatJsonlDocument(text: string, options: FormatJsonlOptions): string {
  const hasTrailingLineEnding = text.length > 0 && TRAILING_LINE_ENDING_PATTERN.test(text);
  const lines = text.split(LINE_ENDING_PATTERN);

  if (hasTrailingLineEnding && lines[lines.length - 1] === '') {
    lines.pop();
  }

  const formattedLines = lines.map((line, index) => formatLine(line, index, options));
  const formattedText = joinFormattedLines(formattedLines, options);

  if (hasTrailingLineEnding) {
    return `${formattedText}${options.eol}`;
  }

  return formattedText;
}

function formatLine(line: string, index: number, options: FormatJsonlOptions): LineResult {
  if (line.trim().length === 0) {
    return { isBlank: true, text: '' };
  }

  try {
    const parsed = JSON.parse(line) as unknown;
    const indentation = options.outputMode === 'pretty' ? options.indentSize : undefined;
    const formatted = JSON.stringify(parsed, null, indentation);

    return {
      isBlank: false,
      text: formatted.replace(/\n/g, options.eol)
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown JSON parsing error';
    throw new Error(`Invalid JSONL record on line ${index + 1}: ${message}`);
  }
}

function joinFormattedLines(lines: LineResult[], options: FormatJsonlOptions): string {
  if (lines.length === 0) {
    return '';
  }

  let output = lines[0]?.text ?? '';

  for (let index = 1; index < lines.length; index += 1) {
    const previous = lines[index - 1];
    const current = lines[index];

    if (!previous || !current) {
      continue;
    }

    const separator =
      options.outputMode === 'pretty' && !previous.isBlank && !current.isBlank
        ? `${options.eol}${options.eol}`
        : options.eol;

    output += separator + current.text;
  }

  return output;
}
