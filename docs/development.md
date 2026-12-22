# Extension development

Use Node 24 and an authenticated GitHub CLI. Run `npm ci`, then `npm run server` to fetch and verify the native server. Press F5 to debug.

- `npm run lint`, `npm run build` and `npm test` check the client and core settings.
- `npm run test:host` runs the built extension against the native server in a temporary workspace.
- `npm run package` builds a platform-specific VSIX. Pass a target such as `npm run package -- linux-x64` to cross-package.

Release Please manages versions. Releases attach packages for Windows, macOS, Linux and Alpine on x64 and ARM64. When Release Please creates a release, the workflow automatically publishes all eight packages to the VS Code Marketplace using OIDC.

[Back to the README](../README.md)
