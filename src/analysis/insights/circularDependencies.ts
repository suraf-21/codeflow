import type { ProjectFile } from '../../types/file';
import type { Insight } from '../../types/insights';

export function detectCircularDependencies(files: ProjectFile[]): Insight[] {
  const fileMap = new Map<string, ProjectFile>();
  const adjacency = new Map<string, string[]>();

  for (const file of files) {
    fileMap.set(file.id, file);
    adjacency.set(file.id, []);
  }

  for (const file of files) {
    for (const imp of file.imports) {
      if (imp.resolutionStatus === 'resolved' && imp.targetFileId && fileMap.has(imp.targetFileId)) {
        adjacency.get(file.id)!.push(imp.targetFileId);
      }
    }
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0 = unvisited, 1 = visiting, 2 = visited
  const stack: string[] = [];
  const seenCycles = new Set<string>();
  const insights: Insight[] = [];

  function dfs(nodeId: string): void {
    state.set(nodeId, 1);
    stack.push(nodeId);

    for (const nextId of adjacency.get(nodeId) ?? []) {
      const nextState = state.get(nextId) ?? 0;
      if (nextState === 1) {
        const cycleStartIdx = stack.indexOf(nextId);
        if (cycleStartIdx >= 0) {
          const cycleNodes = [...stack.slice(cycleStartIdx), nextId];
          const uniqueCycleIds = Array.from(new Set(cycleNodes.slice(0, -1)));
          const cycleSignature = [...uniqueCycleIds].sort().join('|');

          if (!seenCycles.has(cycleSignature) && uniqueCycleIds.length >= 2) {
            seenCycles.add(cycleSignature);
            const affectedPaths = uniqueCycleIds
              .map((id) => fileMap.get(id)?.path ?? id);
            const primaryFileId = uniqueCycleIds[0]!;
            const primaryFile = fileMap.get(primaryFileId);

            insights.push({
              id: `insight:cycle:${cycleSignature}`,
              type: 'circular-dependency',
              title: `Circular import (${affectedPaths.map((p) => p.split('/').pop()).join(' -> ')})`,
              description: `Files form a dependency loop: ${affectedPaths.join(' -> ')} -> ${primaryFile?.path ?? primaryFileId}.`,
              severity: 'warning',
              affectedFileIds: uniqueCycleIds,
              affectedFilePaths: affectedPaths,
              primaryFileId,
              sourceLocation: {
                fileId: primaryFileId,
                filePath: primaryFile?.path ?? '',
                startLine: 1,
                endLine: 1,
              },
              metrics: {
                cycleLength: uniqueCycleIds.length,
              },
            });
          }
        }
      } else if (nextState === 0) {
        dfs(nextId);
      }
    }

    stack.pop();
    state.set(nodeId, 2);
  }

  for (const file of files) {
    if ((state.get(file.id) ?? 0) === 0) {
      dfs(file.id);
    }
  }

  return insights;
}