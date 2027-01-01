<br />
<div align="center">  
  <img src="https://raw.githubusercontent.com/mcarvin8/aplint-vscode/main/images/icon.png" width="128" alt="APLint logo">
  <h1 align="center">APLint for VS Code </h1>

  <p align="center">
    A fast Salesforce linter written in Rust for VS code. <br /> <br /> Check Apex, Flow, Aura, LWC, and project text files as you type. Apply safe fixes without leaving the editor.
    
  </p>
</div>

[![VS Code Marketplace](https://img.shields.io/github/v/release/mcarvin8/aplint-vscode?label=VS%20Code)](https://marketplace.visualstudio.com/items?itemName=mcarvin8.aplint-vscode)
[![CI](https://github.com/mcarvin8/aplint-vscode/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/mcarvin8/aplint-vscode/actions/workflows/test.yml)
[![License](https://img.shields.io/github/license/mcarvin8/aplint-vscode)](https://github.com/mcarvin8/aplint-vscode/blob/main/LICENSE.md)

The extension bundles the native [aplint](https://github.com/mcarvin8/aplint) language server. No Salesforce CLI, authenticated org, Java, Python or separate aplint installation is required.

[Website](https://mcarvin8.github.io/aplint/) · [Rule catalog](https://mcarvin8.github.io/aplint/rules/) · [Benchmarks](https://mcarvin8.github.io/aplint/benchmarks/) · [Sandbox](https://github.com/mcarvin8/aplint-sandbox)

## Install

Install [aplint from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=mcarvin8.aplint-vscode) or run this command in a terminal.

```sh
code --install-extension mcarvin8.aplint-vscode
```

For offline installation, download a [VSIX](https://github.com/mcarvin8/aplint-vscode/releases/latest) and run **Extensions: Install from VSIX...**. Choose the OS and processor of the extension host, including when working remotely. Packages cover Windows, macOS, Linux and Alpine on x64 and ARM64.

## Quick start

1. Open a trusted Salesforce workspace and a supported file, such as an Apex class, trigger, Flow, Aura controller or LWC module (`.js` or `.ts`).
2. Open the **Problems** panel to see findings for the file, including unsaved changes.
3. Try changing an Apex test annotation to `@istest`. Use **Quick Fix** on AL212 to restore `@IsTest`.

Try the [aplint sandbox](https://github.com/mcarvin8/aplint-sandbox) for sample findings.

### Aura JavaScript

Open a controller, helper or renderer such as `aura/Card/CardController.js`.
The bundled server runs [five Aura checks](https://github.com/mcarvin8/aplint/blob/main/docs/rules.md#aura-javascript)
by default. For example, replace `$A.getEvt('c:Ready')` with
`$A.getEvt('markup://c:Ready')` to clear AU003 before saving.

For Lightning Locker projects, include `"locker"` alongside `"aura"` and your other
selectors in `aplint.toml` to enable three additional checks. If you override
`aplint.serverPath`, use aplint 0.13.0 or newer for Aura.

### Lightning Web Components

Open a JavaScript or TypeScript file directly inside `lwc/<bundle>/`, such as
`force-app/main/default/lwc/panel/panel.ts`. The bundled server checks imports, DOM access,
decorators, wire adapters, Apex calls, component lifecycle and deprecated APIs.
No ESLint, `tsconfig.json` or extra file patterns are needed. The server parses
TypeScript without inferring types. LWC checks skip declarations (`.d.ts`), TSX,
nested Jest files and Aura scripts.

For example, type `import 'wire-service';` to see LP031. Replace it with
`import { wire } from 'lwc';` to clear the warning before saving.
See the [48 LWC rules](https://github.com/mcarvin8/aplint/blob/main/docs/rules.md#lwc-javascript-and-typescript).
If you override `aplint.serverPath`, use aplint 0.13.1 or newer for TypeScript.

### Custom Apex XPath rules

Add a rule to your workspace's `aplint.toml` to flag calls to `System.debug` in the Problems panel, including unsaved edits.

```toml
[[xpath]]
name = "NoDebug"
expression = "//MethodCallExpression[lower-case(@FullMethodName) = 'system.debug']"
message = "Remove debug logging"
```

If you have an explicit `select` list, include `NoDebug` or `xpath`. The bundled server runs the [supported XPath subset](https://github.com/mcarvin8/aplint/blob/main/docs/configuration.md#custom-apex-xpath-rules) without Java or PMD. To import existing rules with the CLI, see [PMD migration](https://github.com/mcarvin8/aplint/blob/main/docs/migration.md#custom-pmd-xpath-rules).

### Apply safe fixes on save

Add this to VS Code's `settings.json` to apply [eligible fixes](https://mcarvin8.github.io/aplint/rules/#fixable) when you explicitly save a file.

```json
{
  "editor.codeActionsOnSave": {
    "source.fixAll.aplint": "explicit"
  }
}
```

## Configure project rules

Use the same [aplint.toml](https://github.com/mcarvin8/aplint/blob/main/docs/configuration.md) as the CLI to select rules, override severity, exclude files and define custom Regex and Apex XPath checks.

Each workspace folder starts its own server when you open a matching file. The server reads the nearest configuration from that folder or its ancestors. Changes inside the workspace restart the server automatically. For changes to a parent configuration outside the workspace, run **aplint: Restart Language Server**.

| VS Code setting | Default | Purpose |
| --- | --- | --- |
| `aplint.enable` | `true` | Enable live linting |
| `aplint.projectAnalysis` | `false` | Resolve Apex references, Flow subflows and enabled metadata checks across files in this workspace folder |
| `aplint.serverPath` | Empty | Override the bundled server with an absolute executable path in machine settings |
| `aplint.additionalFilePatterns` | `[]` | Include additional files in Regex checks, such as `["**/*.js", "**/*.cls-meta.xml"]` |

Run **aplint: Show Output** to inspect startup and configuration errors.

## Project-wide checks

By default, aplint checks each open file independently. To include references from other files, open the Salesforce project root in VS Code and enable **Aplint: Project Analysis** in Settings or add this to `.vscode/settings.json`.

```json
{
  "aplint.projectAnalysis": true
}
```

Each workspace folder has its own index. For example, editing a caller can update an `UnusedMethod` warning in another open class before you save. Project mode also resolves interface map keys and Flow subflows. Only open files receive diagnostics. Loose files keep single-file checks.

VS Code forwards changes to Apex classes, triggers, Flows, objects and fields on disk. Run **aplint: Restart Language Server** after changing `sfdx-project.json`, ignore rules or Visualforce controllers. Indexing large projects takes more time and memory at startup. If you override the bundled server, use aplint 0.10.3 or newer for project mode.

For a full report, run `aplint check .` from your project root with the [native CLI](https://github.com/mcarvin8/aplint#installation) or [Node.js CLI](https://github.com/mcarvin8/aplint-node#install).

### Salesforce metadata references

Enable project analysis and open the folder containing `sfdx-project.json`. In `aplint.toml`,
declare only inventories that are complete in your checkout. For example, if all local
Apex classes are present, enable class references and method checks with this setting.

```toml
[metadata]
complete-apex-classes = true
```

Open a permission set, profile, Flow or LWC import to see diagnostics. Adding an
`@AuraEnabled` method in an unsaved Apex class can clear a missing-method warning in an
open LWC. The bundled server supports these checks. Custom servers require aplint 0.14.1
or newer. See [metadata configuration](https://github.com/mcarvin8/aplint/blob/main/docs/configuration.md#salesforce-metadata)
for objects, fields, subflows and package dependencies.

## Documentation

| Guide | Topics |
| --- | --- |
| [Configuration](https://github.com/mcarvin8/aplint/blob/main/docs/configuration.md) | Rule options, severity, custom Regex and XPath rules, and suppressions |
| [Safe autofixes](https://github.com/mcarvin8/aplint/blob/main/docs/autofix.md) | Supported edits and safety checks |
| [Language server](https://github.com/mcarvin8/aplint/blob/main/docs/lsp.md) | Diagnostics, code actions and analysis scope |
| [Development](https://github.com/mcarvin8/aplint-vscode/blob/main/docs/development.md) | Build, test, package and release the extension |

## License

[MIT](https://github.com/mcarvin8/aplint-vscode/blob/main/LICENSE.md)
