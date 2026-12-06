import JSZip from 'jszip';
import type { CompilerPathConfig } from '../types/analysis';
import type { RawImportedFile } from '../types/file';
import { getFileExtension, getFileName, normalizePath } from '../utils/pathUtils';
import { isSupportedFile, MAX_FILE_SIZE_BYTES } from '../utils/fileFilters';

export interface ImportedProjectBundle {
  name: string;
  rootPath: string;
  rawFiles: RawImportedFile[];
  pathConfig?: CompilerPathConfig;
  skippedCount: number;
  warnings: string[];
}

interface DirectoryHandleLike {
  name: string;
  kind: 'directory';
  entries: () => AsyncIterableIterator<[string, FileSystemHandleLike]>;
  queryPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
  requestPermission?: (desc: { mode: 'read' }) => Promise<PermissionState>;
}

interface FileHandleLike {
  name: string;
  kind: 'file';
  getFile: () => Promise<File>;
}

type FileSystemHandleLike = DirectoryHandleLike | FileHandleLike;

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

function isBinaryBuffer(buffer: ArrayBufferLike): boolean {
  const bytes = new Uint8Array(buffer, 0, Math.min(4096, buffer.byteLength));
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0) {
      return true;
    }
  }
  return false;
}

async function decodeTextSafely(file: File, warnings: string[], path: string): Promise<string | null> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    warnings.push(`Skipped "${path}" (exceeds ${Math.round(MAX_FILE_SIZE_BYTES / 1024)} KB size limit).`);
    return null;
  }

  try {
    const buffer = await file.arrayBuffer();
    if (isBinaryBuffer(buffer)) {
      warnings.push(`Skipped binary file "${path}".`);
      return null;
    }
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return decoder.decode(buffer);
  } catch {
    warnings.push(`Skipped "${path}" due to unsupported text encoding or read error.`);
    return null;
  }
}

export function extractCompilerPathConfig(rawFiles: RawImportedFile[]): CompilerPathConfig | undefined {
  const tsconfig = rawFiles.find((f) => getFileName(f.path) === 'tsconfig.json');
  if (!tsconfig) return undefined;

  try {
    const withoutComments = tsconfig.content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    const parsed = JSON.parse(withoutComments) as {
      compilerOptions?: {
        baseUrl?: string;
        paths?: Record<string, string[]>;
      };
    };
    const opts = parsed.compilerOptions;
    if (!opts) return undefined;
    return {
      baseUrl: opts.baseUrl,
      paths: opts.paths,
    };
  } catch {
    return undefined;
  }
}

export async function importFromDirectoryHandle(
  dirHandle: DirectoryHandleLike,
  onFileProgress?: (count: number, currentPath: string) => void
): Promise<ImportedProjectBundle> {
  if (dirHandle.queryPermission) {
    const state = await dirHandle.queryPermission({ mode: 'read' });
    if (state !== 'granted' && dirHandle.requestPermission) {
      const requested = await dirHandle.requestPermission({ mode: 'read' });
      if (requested !== 'granted') {
        throw new Error('Read permission for the selected folder was not granted.');
      }
    }
  }

  const rawFiles: RawImportedFile[] = [];
  const warnings: string[] = [];
  let skippedCount = 0;

  async function walk(currentDir: DirectoryHandleLike, prefix: string): Promise<void> {
    for await (const [, handle] of currentDir.entries()) {
      const relPath = normalizePath(prefix ? `${prefix}/${handle.name}` : handle.name);
      if (handle.kind === 'directory') {
        if (!isSupportedFile(`${relPath}/placeholder.ts`) && getFileName(relPath) === 'node_modules') {
          skippedCount += 1;
          continue;
        }
        await walk(handle, relPath);
      } else if (handle.kind === 'file') {
        if (!isSupportedFile(relPath)) {
          skippedCount += 1;
          continue;
        }
        try {
          const fileObj = await handle.getFile();
          if (!isSupportedFile(relPath, fileObj.size)) {
            skippedCount += 1;
            continue;
          }
          const text = await decodeTextSafely(fileObj, warnings, relPath);
          if (text !== null) {
            rawFiles.push({
              path: relPath,
              name: getFileName(relPath),
              extension: getFileExtension(relPath),
              content: text,
              sizeBytes: fileObj.size,
            });
            onFileProgress?.(rawFiles.length, relPath);
          } else {
            skippedCount += 1;
          }
        } catch {
          skippedCount += 1;
          warnings.push(`Could not read file "${relPath}".`);
        }
      }
    }
  }

  await walk(dirHandle, '');

  if (rawFiles.length === 0) {
    throw new Error('No supported JavaScript, TypeScript, or configuration files were found in the selected folder.');
  }

  return {
    name: dirHandle.name || 'Imported Project',
    rootPath: dirHandle.name || '/',
    rawFiles,
    pathConfig: extractCompilerPathConfig(rawFiles),
    skippedCount,
    warnings,
  };
}

export async function openFolderWithPicker(
  onFileProgress?: (count: number, currentPath: string) => void
): Promise<ImportedProjectBundle | null> {
  if (!supportsDirectoryPicker()) {
    throw new Error('Folder picker is not supported in this browser. Use "Import ZIP" instead.');
  }

  const picker = (window as unknown as {
    showDirectoryPicker: () => Promise<DirectoryHandleLike>;
  }).showDirectoryPicker;

  try {
    const handle = await picker();
    return await importFromDirectoryHandle(handle, onFileProgress);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    throw err;
  }
}

export async function importFromZipFile(
  zipFile: File,
  onFileProgress?: (count: number, currentPath: string) => void
): Promise<ImportedProjectBundle> {
  if (zipFile.size === 0) {
    throw new Error('The selected ZIP file is empty.');
  }

  let archive: JSZip;
  try {
    const buffer = await zipFile.arrayBuffer();
    archive = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('Invalid or corrupted ZIP archive. Please choose a valid .zip file.');
  }

  const rawFiles: RawImportedFile[] = [];
  const warnings: string[] = [];
  let skippedCount = 0;

  const entries = Object.values(archive.files);
  for (const entry of entries) {
    if (entry.dir) continue;
    const normalized = normalizePath(entry.name);
    if (!isSupportedFile(normalized)) {
      skippedCount += 1;
      continue;
    }

    try {
      const uint8 = await entry.async('uint8array');
      if (uint8.byteLength > MAX_FILE_SIZE_BYTES) {
        skippedCount += 1;
        warnings.push(`Skipped "${normalized}" (exceeds file size limit).`);
        continue;
      }
      if (isBinaryBuffer(uint8.buffer)) {
        skippedCount += 1;
        warnings.push(`Skipped binary entry "${normalized}".`);
        continue;
      }
      const decoder = new TextDecoder('utf-8', { fatal: true });
      const content = decoder.decode(uint8);

      rawFiles.push({
        path: normalized,
        name: getFileName(normalized),
        extension: getFileExtension(normalized),
        content,
        sizeBytes: uint8.byteLength,
      });
      onFileProgress?.(rawFiles.length, normalized);
    } catch {
      skippedCount += 1;
      warnings.push(`Skipped entry "${normalized}" due to invalid UTF-8 content.`);
    }
  }

  if (rawFiles.length === 0) {
    throw new Error('No supported JavaScript or TypeScript files were found inside the ZIP archive.');
  }

  const baseName = zipFile.name.replace(/\.zip$/i, '') || 'ZIP Project';

  return {
    name: baseName,
    rootPath: baseName,
    rawFiles,
    pathConfig: extractCompilerPathConfig(rawFiles),
    skippedCount,
    warnings,
  };
}