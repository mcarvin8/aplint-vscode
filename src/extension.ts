import * as vscode from 'vscode';
import { executable, patterns } from './core/settings';

const clients = new Map<string, () => Promise<void>>();
let pending = Promise.resolve();

async function stop() {
  const running = [...clients.values()];
  clients.clear();
  await Promise.allSettled(running.map((dispose) => dispose()));
}

export function activate(context: vscode.ExtensionContext) {
  const output = vscode.window.createOutputChannel('aplint', { log: true });
  const queue = (restart = false) => {
    pending = pending
      .then(async () => {
        if (restart) await stop();
        const config = vscode.workspace.getConfiguration('aplint');
        if (!config.get('enable', true)) return;
        const extra = config.get<string[]>('additionalFilePatterns', []);
        for (const document of vscode.workspace.textDocuments) {
          const folder = vscode.workspace.getWorkspaceFolder(document.uri);
          if (!folder && vscode.workspace.workspaceFolders?.length) continue;
          const key = folder?.uri.toString() ?? '';
          if (clients.has(key)) continue;
          const project =
            folder && vscode.workspace.getConfiguration('aplint', folder.uri).get('projectAnalysis', false);
          const globs = patterns(extra, project);
          if (
            !vscode.languages.match(
              globs.map((pattern) => ({ scheme: 'file', pattern })),
              document,
            )
          )
            continue;
          const command = executable(context.extensionPath, config.get('serverPath', ''));
          const { LanguageClient } = await import('vscode-languageclient/node');
          const files = project
            ? vscode.workspace.createFileSystemWatcher(
                new vscode.RelativePattern(
                  folder,
                  '**/*.{cls,trigger,flow-meta.xml,flow,object,object-meta.xml,field-meta.xml}',
                ),
              )
            : undefined;
          // Executable defaults to stdio. Explicit TransportKind.stdio appends an unsupported --stdio flag.
          const client = new LanguageClient(
            'aplint',
            'aplint',
            {
              command,
              args: project ? ['server', '--project'] : ['server'],
              options: { cwd: folder?.uri.fsPath },
            },
            {
              workspaceFolder: folder,
              synchronize: { fileEvents: files },
              outputChannel: output,
              documentSelector: globs.map((pattern) => ({
                scheme: 'file',
                pattern: folder ? { baseUri: key, pattern } : pattern,
              })),
            },
          );
          const dispose = async () => {
            files?.dispose();
            await client.dispose();
          };
          clients.set(key, dispose);
          try {
            await client.start();
            output.info(
              `Started aplint for ${folder?.name ?? 'loose files'}${project ? ' (project analysis)' : ''}`,
            );
          } catch (error) {
            clients.delete(key);
            await dispose();
            throw error;
          }
        }
      })
      .catch((error) => {
        output.error(String(error));
        void vscode.window
          .showErrorMessage(
            'aplint could not start. Check aplint.serverPath and the aplint output channel.',
            'Show Output',
          )
          .then((answer) => {
            if (answer) output.show();
          });
      });
    return pending;
  };
  const watcher = vscode.workspace.createFileSystemWatcher('**/{aplint.toml,.aplint.toml}');
  context.subscriptions.push(
    output,
    watcher,
    vscode.commands.registerCommand('aplint.restart', () => queue(true)),
    vscode.commands.registerCommand('aplint.showOutput', () => output.show()),
    vscode.workspace.onDidOpenTextDocument(() => queue()),
    vscode.workspace.onDidChangeWorkspaceFolders(() => queue(true)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('aplint')) void queue(true);
    }),
    watcher.onDidChange(() => queue(true)),
    watcher.onDidCreate(() => queue(true)),
    watcher.onDidDelete(() => queue(true)),
  );
  return queue();
}
export async function deactivate() {
  await pending;
  await stop();
}
