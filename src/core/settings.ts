import { isAbsolute, join } from 'node:path';

export function executable(root: string, override: string, platform = process.platform): string {
  const path = override.trim();
  if (path && !isAbsolute(path))
    throw new Error('aplint.serverPath must be an absolute path to an aplint executable.');
  return path || join(root, 'bin', platform === 'win32' ? 'aplint.exe' : 'aplint');
}

export function patterns(extra: string[], project = false): string[] {
  return [
    ...new Set([
      '**/*.cls',
      '**/*.trigger',
      '**/*.flow-meta.xml',
      '**/lwc/*/*.js',
      '**/lwc/*/*.ts',
      '**/aura/*/*{Controller,Helper,Renderer}.js',
      ...(project
        ? [
            '**/*.permissionset-meta.xml',
            '**/*.profile-meta.xml',
            '**/*.field-meta.xml',
            '**/*.object-meta.xml',
            '**/*.object',
            '**/*.flow',
          ]
        : []),
      ...extra.map((s) => s.trim()).filter(Boolean),
    ]),
  ];
}
