import * as vscode from 'vscode';

import { formatJsonlDocument, JsonlOutputMode } from './formatter';
import { previewCurrentJsonlRecord } from './preview';
import { provideJsonlDocumentSymbols } from './symbols';

export function activate(context: vscode.ExtensionContext): void {
  const formattingProvider = vscode.languages.registerDocumentFormattingEditProvider(
    [{ language: 'jsonl' }],
    {
      provideDocumentFormattingEdits(document, options) {
        try {
          const configuration = vscode.workspace.getConfiguration('jsonlFormatter', document);
          const outputMode = configuration.get<JsonlOutputMode>('outputMode', 'compact');
          const indentSize = resolveIndentSize(configuration, options);
          const eol = document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
          const formattedText = formatJsonlDocument(document.getText(), {
            eol,
            indentSize,
            outputMode
          });

          if (formattedText === document.getText()) {
            return [];
          }

          const lastLine = document.lineAt(document.lineCount - 1);
          const fullRange = new vscode.Range(0, 0, document.lineCount - 1, lastLine.text.length);

          return [vscode.TextEdit.replace(fullRange, formattedText)];
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown formatting error';
          void vscode.window.showErrorMessage(message);
          return [];
        }
      }
    }
  );
  const symbolProvider = vscode.languages.registerDocumentSymbolProvider(
    [{ language: 'jsonl' }],
    {
      provideDocumentSymbols(document) {
        return provideJsonlDocumentSymbols(document);
      }
    }
  );
  const previewCommand = vscode.commands.registerCommand(
    'jsonlFormatter.previewCurrentRecord',
    async () => {
      await previewCurrentJsonlRecord();
    }
  );

  context.subscriptions.push(formattingProvider, symbolProvider, previewCommand);
}

function resolveIndentSize(
  configuration: vscode.WorkspaceConfiguration,
  options: vscode.FormattingOptions
): number {
  const configuredIndentSize = configuration.get<number>('indentSize');

  if (typeof configuredIndentSize === 'number' && Number.isInteger(configuredIndentSize) && configuredIndentSize > 0) {
    return configuredIndentSize;
  }

  return Number.isInteger(options.tabSize) && options.tabSize > 0 ? options.tabSize : 2;
}

export function deactivate(): void {}
