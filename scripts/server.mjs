import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const version = 'v0.10.3';
const targets = {
  'win32-x64': 'x86_64-pc-windows-msvc',
  'win32-arm64': 'aarch64-pc-windows-msvc',
  'linux-x64': 'x86_64-unknown-linux-gnu',
  'linux-arm64': 'aarch64-unknown-linux-gnu',
  'alpine-x64': 'x86_64-unknown-linux-musl',
  'alpine-arm64': 'aarch64-unknown-linux-musl',
  'darwin-x64': 'x86_64-apple-darwin',
  'darwin-arm64': 'aarch64-apple-darwin',
};
export const target = process.argv[2] ?? `${process.platform}-${process.arch}`;
if (!Object.hasOwn(targets, target)) throw new Error(`Unsupported VS Code target: ${target}`);
const stem = `aplint-${version}-${targets[target]}`;
const archive = `${stem}.tar.gz`;
const binary = target.startsWith('win32-') ? 'aplint.exe' : 'aplint';
const tmp = mkdtempSync(join(tmpdir(), 'aplint-vsix-'));
try {
  execFileSync(
    'gh',
    ['release', 'download', version, '--repo', 'mcarvin8/aplint', '-p', archive, '-p', `${stem}.sha256`],
    { cwd: tmp, stdio: 'inherit' },
  );
  const hash = createHash('sha256')
    .update(readFileSync(join(tmp, archive)))
    .digest('hex');
  const valid = readFileSync(join(tmp, `${stem}.sha256`), 'utf8')
    .split(/\r?\n/)
    .some((line) => line.split(/\s+\*?/).join(' ') === `${hash} ${archive}`);
  if (!valid) throw new Error(`Checksum mismatch for ${archive}`);
  const entries = execFileSync('tar', ['-tzf', archive], { cwd: tmp, encoding: 'utf8' }).split(/\r?\n/);
  const entry = entries.find((name) => name === binary || name === `./${binary}`);
  if (!entry) throw new Error(`Missing ${binary} in ${archive}`);
  const bytes = execFileSync('tar', ['-xOzf', archive, entry], { cwd: tmp, maxBuffer: 100 * 1024 * 1024 });
  mkdirSync('bin', { recursive: true });
  rmSync(join('bin', binary === 'aplint' ? 'aplint.exe' : 'aplint'), { force: true });
  writeFileSync(join('bin', binary), bytes);
  chmodSync(join('bin', binary), 0o755);
  console.log(`Verified ${archive}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
