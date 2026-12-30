import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { executable, patterns } from '../src/core/settings';

describe('server selection', () => {
  it('uses the bundled executable on the extension host', () => {
    expect(executable('root', '', 'win32')).toBe(join('root', 'bin', 'aplint.exe'));
    expect(executable('root', '  ', 'linux')).toBe(join('root', 'bin', 'aplint'));
  });
  it('allows absolute overrides without evaluating a shell command', () => {
    const path = resolve('tools with spaces', 'aplint');
    expect(executable('root', ` ${path} `)).toBe(path);
    expect(() => executable('root', 'tools/aplint')).toThrow('absolute');
  });
  it('merges extra glob patterns without duplicates', () => {
    expect(patterns(['**/*.cls', '**/lwc/*/*.js', ' **/*.js ', ' '])).toEqual([
      '**/*.cls',
      '**/*.trigger',
      '**/*.flow-meta.xml',
      '**/lwc/*/*.js',
      '**/lwc/*/*.ts',
      '**/aura/*/*{Controller,Helper,Renderer}.js',
      '**/*.js',
    ]);
  });
});
