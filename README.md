# aplint for VS Code

See Salesforce lint findings as you type and apply safe fixes without leaving the editor. The extension includes the [aplint](https://github.com/mcarvin8/aplint) 0.10.1 language server. No Salesforce CLI, org connection, Java or separate aplint install is required.

## Get started

Install the VSIX for your extension host using **Extensions: Install from VSIX...**. In a trusted workspace, open an Apex class, trigger or Flow metadata file. Findings appear in the editor and Problems panel.

Try opening a class with `@istest`. Use **Quick Fix** on the annotation to change it to `@IsTest`. Review the edit and save when ready. To apply [eligible fixes](https://github.com/mcarvin8/aplint/blob/main/docs/autofix.md) on explicit saves, add this to your VS Code settings.

```json
{
  "editor.codeActionsOnSave": {
    "source.fixAll.aplint": "explicit"
  }
}
```

## Configuration

Each workspace folder starts a server when you open a matching file. The server reads [aplint.toml](https://github.com/mcarvin8/aplint/blob/main/docs/configuration.md) from the folder or its ancestors. Editing a project configuration restarts the server. Use **aplint: Restart Language Server** after changing a parent configuration outside the workspace.

| Setting | Default | Purpose |
| --- | --- | --- |
| `aplint.enable` | `true` | Enable live linting |
| `aplint.serverPath` | Empty | Machine-level absolute path to a compatible aplint binary |
| `aplint.additionalFilePatterns` | `[]` | Extra file globs for Regex checks, for example `["**/*.js", "**/*.cls-meta.xml"]` |

Use **aplint: Show Output** to inspect server startup and configuration errors. Only local file URIs on the extension host are supported. In a remote workspace, use the package for the remote OS and processor. Run `aplint check .` separately for project-wide Apex and Flow analysis.

## Development

Use Node 24 and an authenticated GitHub CLI. Run `npm ci`, then `npm run server` to fetch and verify the native server. Press F5 to debug.

- `npm run lint`, `npm run build` and `npm test` check the client and core settings.
- `npm run test:host` runs the built extension against the native server in a temporary workspace.
- `npm run package` builds a platform-specific VSIX. Pass a target such as `npm run package -- linux-x64` to cross-package.

Release Please manages versions. Releases attach packages for Windows, macOS, Linux and Alpine on x64 and ARM64. Marketplace publishing requires an OIDC policy for this repository's `release.yml` and the repository variable `PUBLISH_MARKETPLACE=true`.
