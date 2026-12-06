import type { FileRoleType } from '../types/file';

export function normalizePath(rawPath: string): string {
  const cleaned = rawPath
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .replace(/\/+/g, '/');

  const segments: string[] = [];
  for (const seg of cleaned.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      segments.pop();
    } else {
      segments.push(seg);
    }
  }
  return segments.join('/');
}

export function getFileName(filePath: string): string {
  const normalized = normalizePath(filePath);
  const idx = normalized.lastIndexOf('/');
  return idx >= 0 ? normalized.slice(idx + 1) : normalized;
}

export function getFileExtension(filePath: string): string {
  const name = getFileName(filePath);
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

export function getDirectoryPath(filePath: string): string {
  const normalized = normalizePath(filePath);
  const idx = normalized.lastIndexOf('/');
  return idx >= 0 ? normalized.slice(0, idx) : '';
}

export function countFoldersInFiles(filePaths: string[]): number {
  const folders = new Set<string>();
  for (const filePath of filePaths) {
    const parts = normalizePath(filePath).split('/').filter(Boolean);
    for (let i = 1; i < parts.length; i++) {
      folders.add(parts.slice(0, i).join('/'));
    }
  }
  return folders.size;
}

export function inferFileRole(filePath: string, fileName: string): FileRoleType {
  const lowerName = fileName.toLowerCase();
  const lowerPath = filePath.toLowerCase();

  if (
    lowerName === 'package.json' ||
    lowerName === 'tsconfig.json' ||
    lowerName.startsWith('vite.config.') ||
    lowerName.startsWith('vitest.config.') ||
    lowerName.startsWith('next.config.') ||
    lowerName.endsWith('.config.js') ||
    lowerName.endsWith('.config.ts') ||
    lowerName.endsWith('.config.mjs')
  ) {
    return 'config';
  }

  if (lowerName.endsWith('.tsx') || lowerName.endsWith('.jsx') || lowerPath.includes('/components/')) {
    return 'component';
  }

  if (lowerName.endsWith('.ts') || lowerName.endsWith('.js') || lowerName.endsWith('.mjs') || lowerName.endsWith('.cjs')) {
    return 'module';
  }

  return 'unknown';
}