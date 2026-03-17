import * as vscode from 'vscode';

let previewPanel: vscode.WebviewPanel | undefined;

export async function previewCurrentJsonlRecord(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage('No active editor found.');
    return;
  }

  const document = editor.document;
  if (document.languageId !== 'jsonl') {
    void vscode.window.showErrorMessage('The active file is not a JSONL document.');
    return;
  }

  const activeLine = editor.selection.active.line;
  const line = document.lineAt(activeLine);
  const rawText = line.text.trim();

  if (rawText.length === 0) {
    void vscode.window.showErrorMessage(`Line ${activeLine + 1} is empty. Move the cursor to a JSONL record first.`);
    return;
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    const configuration = vscode.workspace.getConfiguration('jsonlFormatter', document);
    const configuredIndentSize = configuration.get<number>('indentSize');
    const tabSize = typeof editor.options.tabSize === 'number' && editor.options.tabSize > 0 ? editor.options.tabSize : 2;
    const indentSize =
      typeof configuredIndentSize === 'number' && Number.isInteger(configuredIndentSize) && configuredIndentSize > 0
        ? configuredIndentSize
        : tabSize;
    const content = JSON.stringify(parsed, null, indentSize);
    const lineNumber = activeLine + 1;
    const title = `JSONL Record Preview: Line ${lineNumber}`;
    const panel = getOrCreatePreviewPanel(title);

    panel.title = title;
    panel.webview.html = getPreviewHtml({
      documentName: document.fileName.split(/[/\\]/).pop() ?? 'Untitled',
      formattedJson: content,
      lineNumber
    });
    await panel.reveal(vscode.ViewColumn.Beside, true);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown JSON parsing error';
    void vscode.window.showErrorMessage(`Unable to preview line ${activeLine + 1}: ${message}`);
  }
}

function getOrCreatePreviewPanel(title: string): vscode.WebviewPanel {
  if (previewPanel) {
    return previewPanel;
  }

  previewPanel = vscode.window.createWebviewPanel(
    'jsonlRecordPreview',
    title,
    {
      preserveFocus: true,
      viewColumn: vscode.ViewColumn.Beside
    },
    {
      enableScripts: true,
      enableFindWidget: true
    }
  );

  previewPanel.webview.onDidReceiveMessage((message) => {
    if (message?.type === 'copied') {
      void vscode.window.setStatusBarMessage('JSON copied from preview', 2000);
      return;
    }

    if (message?.type === 'copy-failed') {
      void vscode.window.showWarningMessage('Unable to copy JSON from preview.');
    }
  });

  previewPanel.onDidDispose(() => {
    previewPanel = undefined;
  });

  return previewPanel;
}

function getPreviewHtml(input: {
  documentName: string;
  formattedJson: string;
  lineNumber: number;
}): string {
  const escapedJson = escapeHtml(input.formattedJson);
  const escapedDocumentName = escapeHtml(input.documentName);
  const title = escapeHtml(`Record from ${input.documentName}`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    :root {
      color-scheme: light dark;
    }

    body {
      margin: 0;
      font-family: var(--vscode-font-family);
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
    }

    .container {
      padding: 20px;
      display: grid;
      gap: 16px;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .meta {
      display: grid;
      gap: 4px;
    }

    .title {
      font-size: 15px;
      font-weight: 600;
    }

    .subtitle {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }

    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    button {
      border: 1px solid var(--vscode-button-border, transparent);
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      padding: 6px 10px;
      border-radius: 6px;
      cursor: pointer;
    }

    button:hover {
      background: var(--vscode-button-hoverBackground);
    }

    .code-shell {
      border: 1px solid var(--vscode-panel-border);
      border-radius: 10px;
      overflow: hidden;
      background: color-mix(in srgb, var(--vscode-editor-background) 92%, var(--vscode-panel-border));
    }

    .code-header {
      padding: 10px 12px;
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      border-bottom: 1px solid var(--vscode-panel-border);
    }

    pre {
      margin: 0;
      padding: 16px;
      overflow: auto;
      font-family: var(--vscode-editor-font-family);
      font-size: var(--vscode-editor-font-size);
      line-height: 1.55;
      tab-size: 2;
      white-space: pre-wrap;
      word-break: break-word;
    }

    code {
      font-family: inherit;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="meta">
        <div class="title">JSONL Record Preview</div>
        <div class="subtitle">${escapedDocumentName} · Line ${input.lineNumber}</div>
      </div>
      <div class="actions">
        <button id="copyButton" type="button">Copy JSON</button>
      </div>
    </div>

    <div class="code-shell">
      <div class="code-header">Pretty JSON preview</div>
      <pre><code id="jsonContent">${escapedJson}</code></pre>
    </div>
  </div>

  <script>
    const vscodeApi = acquireVsCodeApi();
    const copyButton = document.getElementById('copyButton');
    const jsonContent = document.getElementById('jsonContent');

    copyButton?.addEventListener('click', async () => {
      const text = jsonContent?.textContent ?? '';
      try {
        await navigator.clipboard.writeText(text);
        vscodeApi.postMessage({ type: 'copied' });
      } catch {
        vscodeApi.postMessage({ type: 'copy-failed' });
      }
    });
  </script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
