import * as Comlink from 'comlink';
import type {
  AnalysisInputPayload,
  AnalysisProgressEvent,
  AnalysisResultPayload,
} from '../../types/analysis';
import type { FunctionInfo, ProjectFile } from '../../types/file';
import { parseSourceUnit } from '../parser/parseFile';
import { extractRawImports } from '../parser/extractImports';
import { extractExports } from '../parser/extractExports';
import { extractFunctions } from '../parser/extractFunctions';
import { extractClasses } from '../parser/extractClasses';
import { buildProjectFileIndex, resolveFileImports } from '../resolver/moduleResolver';
import { buildSymbolIndexes, resolveFileFunctionCalls } from '../resolver/symbolResolver';
import { buildProjectGraphs } from '../graph/graphBuilder';
import { detectCircularDependencies } from '../insights/circularDependencies';
import { detectPotentiallyUnusedExports } from '../insights/unusedExports';
import { detectDependencyHotspots } from '../insights/dependencyHotspots';
import { countFoldersInFiles } from '../../utils/pathUtils';

export class CodeFlowAnalysisWorker {
  async analyzeProject(
    payload: AnalysisInputPayload,
    onProgress?: (event: AnalysisProgressEvent) => void
  ): Promise<AnalysisResultPayload> {
    const total = payload.rawFiles.length;
    const parsedUnits = payload.rawFiles.map((raw, idx) => {
      if (onProgress && (idx % 10 === 0 || idx === total - 1)) {
        onProgress({
          stage: 'parsing',
          current: idx + 1,
          total,
          currentFile: raw.path,
          message: `Parsing ${raw.path}`,
        });
      }
      return parseSourceUnit(raw);
    });

    const initialFiles: ProjectFile[] = parsedUnits.map((unit) => {
      if (!unit.sourceFile) {
        return {
          id: unit.fileId,
          path: unit.path,
          name: unit.name,
          extension: unit.extension,
          roleType: unit.roleType,
          content: unit.content,
          lineCount: unit.lineCount,
          sizeBytes: unit.sizeBytes,
          imports: [],
          exports: [],
          functions: [],
          classes: [],
          diagnostics: unit.diagnostics,
          analysisStatus:
            unit.roleType === 'config'
              ? 'skipped'
              : unit.diagnostics.some((d) => d.severity === 'error')
                ? 'error'
                : 'analyzed',
        };
      }

      const exportsList = extractExports(unit.sourceFile);
      const classes = extractClasses(unit.sourceFile, unit.fileId, unit.path);
      const functions = extractFunctions(unit.sourceFile, unit.fileId, unit.path, exportsList);

      return {
        id: unit.fileId,
        path: unit.path,
        name: unit.name,
        extension: unit.extension,
        roleType: unit.roleType,
        content: unit.content,
        lineCount: unit.lineCount,
        sizeBytes: unit.sizeBytes,
        imports: [],
        exports: exportsList,
        functions,
        classes,
        diagnostics: unit.diagnostics,
        analysisStatus: unit.diagnostics.some((d) => d.severity === 'error')
          ? 'error'
          : unit.diagnostics.some((d) => d.severity === 'warning')
            ? 'warning'
            : 'analyzed',
      };
    });

    onProgress?.({
      stage: 'resolving',
      current: 1,
      total: 1,
      message: 'Resolving module imports and function calls',
    });

    const fileIndex = buildProjectFileIndex(initialFiles);
    const filesWithImports: ProjectFile[] = initialFiles.map((file) => {
      const unit = parsedUnits.find((u) => u.fileId === file.id);
      if (!unit?.sourceFile) return file;
      const rawImports = extractRawImports(unit.sourceFile);
      const resolvedImports = resolveFileImports(
        file.id,
        file.path,
        rawImports,
        fileIndex,
        payload.pathConfig
      );
      return {
        ...file,
        imports: resolvedImports,
      };
    });

    const symbolIndexes = buildSymbolIndexes(filesWithImports);
    const filesResolved: ProjectFile[] = filesWithImports.map((file) => ({
      ...file,
      functions: resolveFileFunctionCalls(file, symbolIndexes),
    }));

    const allDependencies = filesResolved.flatMap((f) => f.imports);
    const allFunctions: FunctionInfo[] = filesResolved.flatMap((f) => f.functions);

    onProgress?.({
      stage: 'graphing',
      current: 1,
      total: 1,
      message: 'Building dependency and call graphs',
    });

    const { dependencyGraph, callGraph } = buildProjectGraphs(filesResolved, allFunctions);

    onProgress?.({
      stage: 'insights',
      current: 1,
      total: 1,
      message: 'Detecting circular dependencies, exports, and hotspots',
    });

    const insights = [
      ...detectCircularDependencies(filesResolved),
      ...detectPotentiallyUnusedExports(filesResolved),
      ...detectDependencyHotspots(filesResolved, payload.hotspotThreshold),
    ];

    const folderCount = countFoldersInFiles(filesResolved.map((f) => f.path));
    const analyzedAt = new Date().toISOString();

    onProgress?.({
      stage: 'done',
      current: total,
      total,
      message: 'Analysis complete',
    });

    return {
      files: filesResolved,
      dependencies: allDependencies,
      functions: allFunctions,
      dependencyGraph,
      callGraph,
      insights,
      folderCount,
      analyzedAt,
    };
  }
}

Comlink.expose(new CodeFlowAnalysisWorker());