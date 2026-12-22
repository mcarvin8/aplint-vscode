import { execFileSync } from 'node:child_process';
import AdmZip from 'adm-zip';
import { target } from './server.mjs';

const output = `aplint-vscode-${target}.vsix`;
execFileSync(
  process.execPath,
  ['node_modules/@vscode/vsce/vsce', 'package', '--no-dependencies', '--target', target, '--out', output],
  { stdio: 'inherit' },
);

// Windows hosts cannot set POSIX mode bits on the source binary. Ensure the
// archive carries them when cross-packaging for a Unix extension host.
if (!target.startsWith('win32-')) {
  const zip = new AdmZip(output);
  const server = zip.getEntry('extension/bin/aplint');
  if (!server) throw new Error('VSIX is missing the language server');
  if (server.header.attr >>> 16 !== 0o100755) {
    server.header.made = (3 << 8) | 20;
    server.header.attr = (0o100755 << 16) >>> 0;
    zip.writeZip(output);
  }
}
