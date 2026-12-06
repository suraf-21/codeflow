import * as ts from 'typescript';
import type { FileDiagnostic, RawImportedFile } from '../../types/file';
import { getFileExtension, getFileName, inferFileRole, normalizePath } from '../../utils/pathUtils';
import { isAnalyzableSourceFile } from '../../utils/fileFilters';

export interface ParsedSourceUnit {
  fileId: string;
  path: string;
  name: string;
  extension: string;
  roleType: ReturnType<typeof inferFileRole>;
  content: string;
  lineCount: number;
  sizeBytes: number;
  sourceFile: ts.SourceFile | null;
  diagnostics: FileDiagnostic[];
}

export function getScriptKindFromExtension(ext: string): ts.ScriptKind {
  switch (ext) {
    case '.tsx':
      return ts.ScriptKind.TSX;
    case '.jsx':
      return ts.ScriptKind.JSX;
    case '.js':
    case '.mjs':
    case '.cjs':
      return ts.ScriptKind.JS;
    case '.json':
      return ts.ScriptKind.JSON;
    case '.ts':
    default:
      return ts.ScriptKind.TS;
  }
}

export function parseSourceUnit(raw: RawImportedFile): ParsedSourceUnit {
  const normalizedPath = normalizePath(raw.path);
  const name = raw.name || getFileName(normalizedPath);
  const extension = raw.extension || getFileExtension(normalizedPath);
  const roleType = inferFileRole(normalizedPath, name);
  const lineCount = raw.content.length === 0 ? 0 : raw.content.split(/\r\n|\r|\n/).length;
  const diagnostics: FileDiagnostic[] = [];
  const fileId = `file:${normalizedPath}`;

  if (name === 'package.json' || name.startsWith('tsconfig')) {
    try {
      JSON.parse(raw.content);
    } catch {
      diagnostics.push({
        severity: 'warning',
        message: `${name} contains comments or trailing commas; treating as configuration file.`,
        line: 1,
      });
    }
    return {
      fileId,
      path: normalizedPath,
      name,
      extension,
      roleType,
      content: raw.content,
      lineCount,
      sizeBytes: raw.sizeBytes,
      sourceFile: null,
      diagnostics,
    };
  }

  if (!isAnalyzableSourceFile(normalizedPath)) {
    return {
      fileId,
      path: normalizedPath,
      name,
      extension,
      roleType,
      content: raw.content,
      lineCount,
      sizeBytes: raw.sizeBytes,
      sourceFile: null,
      diagnostics,
    };
  }

  try {
    const scriptKind = getScriptKindFromExtension(extension);
    const sourceFile = ts.createSourceFile(
      normalizedPath,
      raw.content,
      ts.ScriptTarget.Latest,
      true,
      scriptKind
    );

    const parseDiagnosticsHolder = sourceFile as ts.SourceFile & {
      parseDiagnostics?: ts.Diagnostic[];
    };
    const syntaxErrors = parseDiagnosticsHolder.parseDiagnostics ?? [];

    for (const diag of syntaxErrors) {
      const line =
        diag.file && typeof diag.start === 'number'
          ? diag.file.getLineAndCharacterOfPosition(diag.start).line + 1
          : 1;
      const text = ts.flattenDiagnosticMessageText(diag.messageText, ' ');
      diagnostics.push({
        severity: 'warning',
        message: `Syntax issue: ${text}`,
        line,
      });
    }

    return {
      fileId,
      path: normalizedPath,
      name,
      extension,
      roleType,
      content: raw.content,
      lineCount,
      sizeBytes: raw.sizeBytes,
      sourceFile,
      diagnostics,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown parser failure';
    diagnostics.push({
      severity: 'error',
      message: `Failed to parse source file: ${message}`,
      line: 1,
    });
    return {
      fileId,
      path: normalizedPath,
      name,
      extension,
      roleType,
      content: raw.content,
      lineCount,
      sizeBytes: raw.sizeBytes,
      sourceFile: null,
      diagnostics,
    };
  }
}