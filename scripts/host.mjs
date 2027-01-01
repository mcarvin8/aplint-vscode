import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';

const folder = mkdtempSync(join(tmpdir(), 'aplint-test-'));
try {
  const aura = join(folder, 'force-app', 'main', 'default', 'aura', 'Card');
  mkdirSync(aura, { recursive: true });
  writeFileSync(join(aura, 'CardController.js'), "$A.getEvt('c:Ready');");
  const bundle = join(folder, 'force-app', 'main', 'default', 'lwc', 'panel');
  mkdirSync(bundle, { recursive: true });
  writeFileSync(join(bundle, 'panel.js'), "import 'wire-service';");
  writeFileSync(
    join(bundle, 'helper.ts'),
    "import find from '@salesforce/apex/Search.find';\nexport function run(): void { find('Acme'); }",
  );
  writeFileSync(join(folder, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: '.' }] }));
  writeFileSync(join(folder, 'Search.cls'), 'public class Search {}');
  writeFileSync(
    join(folder, 'Team.permissionset-meta.xml'),
    '<PermissionSet><classAccesses><apexClass>Absent</apexClass></classAccesses></PermissionSet>',
  );
  writeFileSync(join(folder, 'Example.cls'), '@istest class Example {}');
  writeFileSync(
    join(folder, 'aplint.toml'),
    `select=['AL212','AL310','xpath','lwc','aura','metadata']
[metadata]
complete-apex-classes=true
[[xpath]]
name='NoDebug'
expression="//MethodCallExpression[lower-case(@FullMethodName) = 'system.debug']"
message='Remove debug logging'
`,
  );
  writeFileSync(
    join(folder, 'Service.cls'),
    'class Service { public static void run(){} public static void other(){} }',
  );
  writeFileSync(join(folder, 'Caller.cls'), 'class Caller { void go(){ Service.run(); } }');
  await runTests({
    extensionDevelopmentPath: resolve('.'),
    extensionTestsPath: resolve('test/host.cjs'),
    launchArgs: [folder, '--disable-extensions', '--disable-workspace-trust'],
  });
} finally {
  rmSync(folder, { recursive: true, force: true });
}
