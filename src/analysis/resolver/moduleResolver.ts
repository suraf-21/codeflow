import type { CompilerPathConfig } from '../../types/analysis';
import type { ImportRelationship, ProjectFile, RawImportItem } from '../../types/file';
import { classifyImportRelationship } from '../parser/extractImports';
import { getDirectoryPath, normalizePath } from '../../utils/pathUtils';

const NODE_BUILTINS = new Set([
  'fs',
  'path',
  'url',
  'http',
  'https',
  'crypto',
  'os',
  'util',
  'stream',
  'events',
  'assert',
  'buffer',
  'child_process',
  'worker_threads',
]);

const RESOLUTION_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json'];

export interface ProjectFileIndex {
  byPath: Map<string, ProjectFile>;
  byFileId: Map<string, ProjectFile>;
}

export function buildProjectFileIndex(files: ProjectFile[]): ProjectFileIndex {
  const byPath = new Map<string, ProjectFile>();
  const byFileId = new Map<string, ProjectFile>();
  for (const file of files) {
    byPath.set(normalizePath(file.path), file);
    byFileId.set(file.id, file);
  }
  return { byPath, byFileId };
}

function matchCandidatePath(
  candidateBase: string,
  index: ProjectFileIndex
): ProjectFile | undefined {
  const normalized = normalizePath(candidateBase);
  if (index.byPath.has(normalized)) {
    return index.byPath.get(normalized);
  }

  for (const ext of RESOLUTION_EXTENSIONS) {
    const withExt = `${normalized}${ext}`;
    if (index.byPath.has(withExt)) {
      return index.byPath.get(withExt);
    }
  }

  for (const ext of RESOLUTION_EXTENSIONS) {
    const indexFile = `${normalized}/index${ext}`;
    if (index.byPath.has(indexFile)) {
      return index.byPath.get(indexFile);
    }
  }

  return undefined;
}

function resolveAliasCandidates(
  specifier: string,
  pathConfig?: CompilerPathConfig
): string[] {
  if (!pathConfig) return [];
  const candidates: string[] = [];
  const base = pathConfig.baseUrl ? normalizePath(pathConfig.baseUrl) : '';

  if (pathConfig.paths) {
    for (const [pattern, targets] of Object.entries(pathConfig.paths)) {
      const starIdx = pattern.indexOf('*');
      if (starIdx === -1) {
        if (specifier === pattern) {
          for (const target of targets) {
            const cleanTarget = target.replace(/^\.\//, '');
            candidates.push(base ? `${base}/${cleanTarget}` : cleanTarget);
          }
        }
      } else {
        const prefix = pattern.slice(0, starIdx);
        const suffix = pattern.slice(starIdx + 1);
        if (specifier.startsWith(prefix) && specifier.endsWith(suffix)) {
          const matched = specifier.slice(
            prefix.length,
            specifier.length - suffix.length || undefined
          );
          for (const target of targets) {
            const replaced = target.replace('*', matched).replace(/^\.\//, '');
            candidates.push(base ? `${base}/${replaced}` : replaced);
          }
        }
      }
    }
  }

  if (specifier.startsWith('@/') || specifier.startsWith('~/')) {
    const rest = specifier.slice(2);
    candidates.push(`src/${rest}`);
    candidates.push(rest);
  }

  return candidates;
}

export function resolveFileImports(
  sourceFileId: string,
  sourceFilePath: string,
  rawImports: RawImportItem[],
  index: ProjectFileIndex,
  pathConfig?: CompilerPathConfig
): ImportRelationship[] {
  const dir = getDirectoryPath(sourceFilePath);
  const relationships: ImportRelationship[] = [];

  rawImports.forEach((raw, idx) => {
    const relationshipType = classifyImportRelationship(raw);
    const spec = raw.sourceSpecifier;
    const baseRel = {
      id: `${sourceFileId}:imp:${idx}:${raw.line}`,
      sourceFileId,
      sourceFilePath,
      specifier: spec,
      importedSymbols: raw.importedSymbols,
      relationshipType,
      line: raw.line,
    };

    const cleanBuiltin = spec.replace(/^node:/, '');
    if (NODE_BUILTINS.has(cleanBuiltin)) {
      relationships.push({
        ...baseRel,
        targetFileId: null,
        targetFilePath: null,
        resolutionStatus: 'builtin',
        reason: 'Node.js built-in module',
      });
      return;
    }

    if (spec.startsWith('./') || spec.startsWith('../') || spec === '.') {
      const targetPath = normalizePath(dir ? `${dir}/${spec}` : spec);
      const matched = matchCandidatePath(targetPath, index);
      if (matched) {
        relationships.push({
          ...baseRel,
          targetFileId: matched.id,
          targetFilePath: matched.path,
          resolutionStatus: 'resolved',
        });
      } else {
        relationships.push({
          ...baseRel,
          targetFileId: null,
          targetFilePath: null,
          resolutionStatus: 'unresolved',
          reason: `Could not locate target file for "${spec}"`,
        });
      }
      return;
    }

    const aliasCandidates = resolveAliasCandidates(spec, pathConfig);
    if (aliasCandidates.length > 0) {
      for (const candidate of aliasCandidates) {
        const matched = matchCandidatePath(candidate, index);
        if (matched) {
          relationships.push({
            ...baseRel,
            targetFileId: matched.id,
            targetFilePath: matched.path,
            resolutionStatus: 'resolved',
          });
          return;
        }
      }
      relationships.push({
        ...baseRel,
        targetFileId: null,
        targetFilePath: null,
        resolutionStatus: 'unresolved',
        reason: `Alias "${spec}" did not match an analyzed project file`,
      });
      return;
    }

    relationships.push({
      ...baseRel,
      targetFileId: null,
      targetFilePath: null,
      resolutionStatus: 'external',
      reason: 'External package or unmapped module specifier',
    });
  });

  return relationships;
}