const assert = require('node:assert/strict');
const vscode = require('vscode');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(get, description) {
  for (let i = 0; i < 150; i++) {
    const result = await get();
    if (result) return result;
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

exports.run = async () => {
  const extension = vscode.extensions.getExtension('mcarvin8.aplint-vscode');
  assert.ok(extension);
  await extension.activate();
  const root = vscode.workspace.workspaceFolders[0].uri;
  const uri = vscode.Uri.joinPath(root, 'Example.cls');
  const doc = await vscode.workspace.openTextDocument(uri);
  await vscode.window.showTextDocument(doc);
  const issue = () =>
    vscode.languages.getDiagnostics(uri).find((d) => d.source === 'aplint' && d.code === 'AL212');
  const diagnostic = await waitFor(issue, 'AL212');
  const actions = await vscode.commands.executeCommand(
    'vscode.executeCodeActionProvider',
    uri,
    diagnostic.range,
    'quickfix',
  );
  const fix = actions.find((action) => action.title.includes('AL212'));
  assert.ok(fix?.edit, JSON.stringify(actions));
  const all = await vscode.commands.executeCommand(
    'vscode.executeCodeActionProvider',
    uri,
    diagnostic.range,
    'source.fixAll.aplint',
  );
  assert.ok(all.some((action) => action.kind?.value === 'source.fixAll.aplint' && action.edit));
  assert.ok(await vscode.workspace.applyEdit(fix.edit));
  assert.ok(doc.getText().startsWith('@IsTest'));
  await waitFor(() => !issue(), 'diagnostics to clear on unsaved change');
  assert.ok(doc.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await vscode.commands.executeCommand('aplint.restart');
  await waitFor(issue, 'AL212 after restart');
  console.log('aplint host test passed');
};
