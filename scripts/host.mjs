import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';

const folder = mkdtempSync(join(tmpdir(), 'aplint-test-'));
try {
  writeFileSync(join(folder, 'Example.cls'), '@istest class Example {}');
  writeFileSync(join(folder, 'aplint.toml'), "select=['AL212']");
  await runTests({
    extensionDevelopmentPath: resolve('.'),
    extensionTestsPath: resolve('test/host.cjs'),
    launchArgs: [folder, '--disable-extensions', '--disable-workspace-trust'],
  });
} finally {
  rmSync(folder, { recursive: true, force: true });
}
