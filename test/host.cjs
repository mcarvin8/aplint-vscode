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
  // Open the bundle first so an Apex document cannot hide an activation bug.
  const panel = vscode.Uri.joinPath(root, 'force-app', 'main', 'default', 'lwc', 'panel', 'panel.js');
  const js = await vscode.workspace.openTextDocument(panel);
  await vscode.window.showTextDocument(js);
  const wireIssue = () =>
    vscode.languages.getDiagnostics(panel).find((d) => d.source === 'aplint' && d.code === 'LP031');
  await waitFor(wireIssue, 'automatic LWC diagnostics');
  const eventIssue = () =>
    vscode.languages.getDiagnostics(panel).find((d) => d.source === 'aplint' && d.code === 'LW019');
  const event = new vscode.WorkspaceEdit();
  event.replace(panel, js.lineAt(0).range, "new Event('change');");
  assert.ok(await vscode.workspace.applyEdit(event));
  await waitFor(() => eventIssue() && !wireIssue(), 'LW019 on an unsaved edit');
  const change = new vscode.WorkspaceEdit();
  change.replace(panel, js.lineAt(0).range, "import { wire } from 'lwc';");
  assert.ok(await vscode.workspace.applyEdit(change));
  await waitFor(() => !eventIssue() && !wireIssue(), 'LWC diagnostic to clear after an unsaved edit');
  assert.ok(js.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(wireIssue, 'LWC diagnostic after revert');

  const typed = vscode.Uri.joinPath(root, 'force-app', 'main', 'default', 'lwc', 'panel', 'helper.ts');
  const helper = await vscode.workspace.openTextDocument(typed);
  await vscode.window.showTextDocument(helper);
  const apexCall = () =>
    vscode.languages.getDiagnostics(typed).find((d) => d.source === 'aplint' && d.code === 'LT004');
  await waitFor(apexCall, 'automatic TypeScript LWC diagnostics');
  const typedEdit = new vscode.WorkspaceEdit();
  typedEdit.replace(typed, helper.lineAt(1).range, "export function run(): void { find({ term: 'Acme' }); }");
  assert.ok(await vscode.workspace.applyEdit(typedEdit));
  await waitFor(() => !apexCall(), 'TypeScript diagnostic to clear before saving');
  assert.ok(helper.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(apexCall, 'TypeScript diagnostic after revert');

  const card = vscode.Uri.joinPath(root, 'force-app', 'main', 'default', 'aura', 'Card', 'CardController.js');
  const controller = await vscode.workspace.openTextDocument(card);
  await vscode.window.showTextDocument(controller);
  const auraIssue = () =>
    vscode.languages.getDiagnostics(card).find((d) => d.source === 'aplint' && d.code === 'AU003');
  await waitFor(auraIssue, 'Aura controller diagnostics');
  const auraEdit = new vscode.WorkspaceEdit();
  auraEdit.replace(card, controller.lineAt(0).range, "$A.getEvt('markup://c:Ready');");
  assert.ok(await vscode.workspace.applyEdit(auraEdit));
  await waitFor(() => !auraIssue(), 'Aura diagnostic to clear before saving');
  assert.ok(controller.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(auraIssue, 'Aura diagnostic after revert');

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
  const debugIssue = () =>
    vscode.languages.getDiagnostics(uri).find((d) => d.source === 'aplint' && d.code === 'NoDebug');
  const debugEdit = new vscode.WorkspaceEdit();
  debugEdit.insert(uri, doc.positionAt(doc.getText().lastIndexOf('}')), 'void run(){ System.debug(1); }');
  assert.ok(await vscode.workspace.applyEdit(debugEdit));
  assert.ok(doc.isDirty);
  assert.equal((await waitFor(debugIssue, 'custom XPath diagnostic')).message, 'Remove debug logging');
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => issue() && !debugIssue(), 'XPath diagnostic cleared after revert');

  const service = vscode.Uri.joinPath(root, 'Service.cls');
  const caller = vscode.Uri.joinPath(root, 'Caller.cls');
  await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(service), { preview: false });
  const unused = () => vscode.languages.getDiagnostics(service).find((d) => d.code === 'AL310')?.message;
  const config = vscode.workspace.getConfiguration('aplint', root);
  assert.equal(config.get('projectAnalysis'), false);
  await config.update('projectAnalysis', true, vscode.ConfigurationTarget.Workspace);
  await waitFor(() => unused()?.includes("'other'"), 'workspace reference from closed Caller.cls');

  // A disk change to a closed caller must refresh the still-open service.
  const source = 'class Caller { void go(){ Service.other(); } }';
  await vscode.workspace.fs.writeFile(caller, Buffer.from(source));
  await waitFor(() => unused()?.includes("'run'"), 'watched caller change');

  const callerDoc = await vscode.workspace.openTextDocument(caller);
  await vscode.window.showTextDocument(callerDoc);
  const edit = new vscode.WorkspaceEdit();
  edit.replace(caller, callerDoc.lineAt(0).range, source.replace('other', 'run'));
  assert.ok(await vscode.workspace.applyEdit(edit));
  await waitFor(() => unused()?.includes("'other'"), 'unsaved caller change');
  assert.ok(callerDoc.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => unused()?.includes("'run'"), 'reverted caller change');
  const permission = vscode.Uri.joinPath(root, 'Team.permissionset-meta.xml');
  await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(permission), {
    preview: false,
  });
  const missingClass = () => vscode.languages.getDiagnostics(permission).some((d) => d.code === 'MD001');
  await waitFor(missingClass, 'permission set class check');
  await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(typed), { preview: false });
  const missingMethod = () => vscode.languages.getDiagnostics(typed).some((d) => d.code === 'MD007');
  await waitFor(missingMethod, 'LWC import of missing Apex method');
  const search = vscode.Uri.joinPath(root, 'Search.cls');
  const searchDoc = await vscode.workspace.openTextDocument(search);
  await vscode.window.showTextDocument(searchDoc);
  const methodEdit = new vscode.WorkspaceEdit();
  methodEdit.insert(
    search,
    searchDoc.positionAt(searchDoc.getText().lastIndexOf('}')),
    '@AuraEnabled public static void find() {}',
  );
  assert.ok(await vscode.workspace.applyEdit(methodEdit));
  await waitFor(() => !missingMethod(), 'unsaved Apex method clears the LWC warning');
  assert.ok(searchDoc.isDirty);
  await vscode.commands.executeCommand('workbench.action.files.revert');
  await waitFor(missingMethod, 'LWC warning after reverting the method');

  await config.update('projectAnalysis', false, vscode.ConfigurationTarget.Workspace);
  await vscode.commands.executeCommand('aplint.restart');
  await waitFor(issue, 'single-file mode after disabling project analysis');
  assert.equal(unused(), undefined);
  await waitFor(
    () => !missingClass() && !missingMethod(),
    'metadata diagnostics cleared in single-file mode',
  );
  console.log('aplint host test passed');
};
