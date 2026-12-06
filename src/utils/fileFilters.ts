import { getFileExtension, getFileName, normalizePath } from './pathUtils';

export const SUPPORTED_CODE_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.mjs',
  '.cjs',
]);

export const RECOGNIZED_CONFIG_NAMES = new Set([
  'package.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'vite.config.ts',
  'vite.config.js',
  'vite.config.mjs',
  'vitest.config.ts',
  'vitest.config.js',
]);

export const IGNORED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  '.svn',
  '.hg',
  'dist',
  'build',
  'out',
  'coverage',
  '.next',
  '.nuxt',
  '.turbo',
  '.cache',
  '.vscode',
  '.idea',
]);

export const MAX_FILE_SIZE_BYTES = 1_500_000; // 1.5 MB per file guard

export function isIgnoredPath(filePath: string): boolean {
  const segments = normalizePath(filePath).split('/').filter(Boolean);
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (seg && IGNORED_DIRECTORIES.has(seg)) {
      return true;
    }
  }
  const fileName = segments[segments.length - 1] ?? '';
  if (fileName === '.DS_Store' || fileName.endsWith('.min.js') || fileName.endsWith('.d.ts')) {
    return true;
  }
  return false;
}

export function isSupportedFile(filePath: string, sizeBytes?: number): boolean {
  if (isIgnoredPath(filePath)) return false;
  if (typeof sizeBytes === 'number' && sizeBytes > MAX_FILE_SIZE_BYTES) return false;

  const fileName = getFileName(filePath);
  if (RECOGNIZED_CONFIG_NAMES.has(fileName)) return true;

  const ext = getFileExtension(filePath);
  return SUPPORTED_CODE_EXTENSIONS.has(ext);
}

export function isAnalyzableSourceFile(filePath: string): boolean {
  if (isIgnoredPath(filePath)) return false;
  const ext = getFileExtension(filePath);
  return SUPPORTED_CODE_EXTENSIONS.has(ext);
}