import type { ProjectFile } from '../../types/file';
import type {
  DependencyEdgeKind,
  DependencyGraphData,
  DependencyGraphEdge,
  DependencyGraphNode,
  GraphNodePosition,
} from '../../types/graph';

function computeLayeredLayout(
  nodeIds: string[],
  edges: Array<{ source: string; target: string }>
): Map<string, GraphNodePosition> {
  const positions = new Map<string, GraphNodePosition>();
  if (nodeIds.length === 0) return positions;

  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const id of nodeIds) {
    adj.set(id, []);
    inDegree.set(id, 0);
  }

  for (const edge of edges) {
    if (edge.source === edge.target) continue;
    if (adj.has(edge.source) && inDegree.has(edge.target)) {
      adj.get(edge.source)!.push(edge.target);
      inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const layer = new Map<string, number>();
  for (const id of queue) layer.set(id, 0);

  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    const currentLayer = layer.get(current) ?? 0;

    for (const next of adj.get(current) ?? []) {
      const nextLayer = Math.max(layer.get(next) ?? 0, currentLayer + 1);
      layer.set(next, nextLayer);
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, Math.max(0, nextDeg));
      if (nextDeg === 0 && !visited.has(next)) {
        queue.push(next);
      }
    }
  }

  // Assign deterministic fallback layers to cycle nodes or remaining nodes
  let maxAssignedLayer = 0;
  for (const l of layer.values()) {
    if (l > maxAssignedLayer) maxAssignedLayer = l;
  }

  for (const id of nodeIds) {
    if (!layer.has(id)) {
      layer.set(id, maxAssignedLayer);
    }
  }

  const columns = new Map<number, string[]>();
  for (const id of nodeIds) {
    const col = layer.get(id) ?? 0;
    if (!columns.has(col)) columns.set(col, []);
    columns.get(col)!.push(id);
  }

  const xGap = 300;
  const yGap = 115;

  const sortedCols = Array.from(columns.keys()).sort((a, b) => a - b);
  for (const col of sortedCols) {
    const idsInCol = columns.get(col) ?? [];
    idsInCol.forEach((id, rowIdx) => {
      positions.set(id, {
        x: 60 + col * xGap,
        y: 60 + rowIdx * yGap,
      });
    });
  }

  return positions;
}

export function buildDependencyGraph(files: ProjectFile[]): DependencyGraphData {
  const analyzedFiles = files.filter((f) => f.analysisStatus !== 'skipped');
  const fileMap = new Map<string, ProjectFile>();
  for (const f of analyzedFiles) {
    fileMap.set(f.id, f);
  }

  const incomingCount = new Map<string, number>();
  const outgoingCount = new Map<string, number>();
  const circularNodes = new Set<string>();
  const unresolvedNodes = new Set<string>();

  for (const f of analyzedFiles) {
    incomingCount.set(f.id, 0);
    outgoingCount.set(f.id, 0);
  }

  const resolvedPairs = new Set<string>();
  for (const f of analyzedFiles) {
    for (const imp of f.imports) {
      if (imp.resolutionStatus === 'resolved' && imp.targetFileId && fileMap.has(imp.targetFileId)) {
        resolvedPairs.add(`${f.id}->${imp.targetFileId}`);
      }
    }
  }

  const edges: DependencyGraphEdge[] = [];
  for (const f of analyzedFiles) {
    for (const imp of f.imports) {
      if (imp.resolutionStatus === 'resolved' && imp.targetFileId && fileMap.has(imp.targetFileId)) {
        const isReverseEdge = resolvedPairs.has(`${imp.targetFileId}->${f.id}`);
        const kind: DependencyEdgeKind = isReverseEdge ? 'circular' : 'resolved';
        if (isReverseEdge) {
          circularNodes.add(f.id);
          circularNodes.add(imp.targetFileId);
        }

        outgoingCount.set(f.id, (outgoingCount.get(f.id) ?? 0) + 1);
        incomingCount.set(imp.targetFileId, (incomingCount.get(imp.targetFileId) ?? 0) + 1);

        edges.push({
          id: `edge:${imp.id}`,
          source: f.id,
          target: imp.targetFileId,
          label: imp.importedSymbols.length > 0 ? imp.importedSymbols.slice(0, 3).join(', ') : imp.specifier,
          specifier: imp.specifier,
          importedSymbols: imp.importedSymbols,
          resolutionStatus: 'resolved',
          kind,
          line: imp.line,
        });
      } else if (imp.resolutionStatus === 'unresolved') {
        unresolvedNodes.add(f.id);
        const unresolvedNodeId = `unresolved:${f.id}:${imp.line}:${imp.specifier}`;
        edges.push({
          id: `edge:${imp.id}`,
          source: f.id,
          target: unresolvedNodeId,
          label: `${imp.specifier} (unresolved)`,
          specifier: imp.specifier,
          importedSymbols: imp.importedSymbols,
          resolutionStatus: 'unresolved',
          kind: 'unresolved',
          line: imp.line,
        });
      }
    }
  }

  const allNodeIds = analyzedFiles.map((f) => f.id);
  const layoutPositions = computeLayeredLayout(
    allNodeIds,
    edges.filter((e) => e.resolutionStatus === 'resolved').map((e) => ({ source: e.source, target: e.target }))
  );

  const nodes: DependencyGraphNode[] = analyzedFiles.map((f) => ({
    id: f.id,
    fileId: f.id,
    label: f.name,
    filePath: f.path,
    extension: f.extension,
    roleType: f.roleType,
    incomingCount: incomingCount.get(f.id) ?? 0,
    outgoingCount: outgoingCount.get(f.id) ?? 0,
    functionCount: f.functions.length,
    lineCount: f.lineCount,
    hasCircularEdge: circularNodes.has(f.id),
    hasUnresolvedImport: unresolvedNodes.has(f.id),
    position: layoutPositions.get(f.id) ?? { x: 60, y: 60 },
  }));

  return { nodes, edges };
}