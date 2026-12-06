import type { FunctionCall, FunctionInfo, ProjectFile } from '../../types/file';

export interface ResolvedCallIndexes {
  localFunctionsByFileAndName: Map<string, FunctionInfo>;
  exportedFunctionsByFileAndName: Map<string, FunctionInfo>;
}

export function buildSymbolIndexes(files: ProjectFile[]): ResolvedCallIndexes {
  const localFunctionsByFileAndName = new Map<string, FunctionInfo>();
  const exportedFunctionsByFileAndName = new Map<string, FunctionInfo>();

  for (const file of files) {
    for (const fn of file.functions) {
      localFunctionsByFileAndName.set(`${file.id}::${fn.name}`, fn);
      if (fn.exported) {
        exportedFunctionsByFileAndName.set(`${file.id}::${fn.name}`, fn);
      }
    }
  }

  return { localFunctionsByFileAndName, exportedFunctionsByFileAndName };
}

export function resolveFileFunctionCalls(
  file: ProjectFile,
  indexes: ResolvedCallIndexes
): FunctionInfo[] {
  const importedTargetFileIds = new Set<string>();
  for (const imp of file.imports) {
    if (imp.resolutionStatus === 'resolved' && imp.targetFileId) {
      importedTargetFileIds.add(imp.targetFileId);
    }
  }

  return file.functions.map((fn) => {
    const resolvedCalls: FunctionCall[] = fn.calls.map((call) => {
      const localMatch = indexes.localFunctionsByFileAndName.get(
        `${file.id}::${call.calleeName}`
      );
      if (localMatch) {
        return {
          ...call,
          calleeId: localMatch.id,
          targetFileId: localMatch.fileId,
          resolutionStatus: 'resolved-local',
        };
      }

      for (const targetFileId of importedTargetFileIds) {
        const importedMatch = indexes.exportedFunctionsByFileAndName.get(
          `${targetFileId}::${call.calleeName}`
        );
        if (importedMatch) {
          return {
            ...call,
            calleeId: importedMatch.id,
            targetFileId: importedMatch.fileId,
            resolutionStatus: 'resolved-imported',
          };
        }
      }

      return {
        ...call,
        calleeId: null,
        targetFileId: null,
        resolutionStatus: 'unresolved',
        note: 'Unresolved statically (external, method, callback, or dynamic call)',
      };
    });

    return {
      ...fn,
      calls: resolvedCalls,
    };
  });
}