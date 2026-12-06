import type { ProjectFile } from '../../types/file';
import type { Insight } from '../../types/insights';

export const DEFAULT_HOTSPOT_THRESHOLD = 4;

export function detectDependencyHotspots(
  files: ProjectFile[],
  threshold: number = DEFAULT_HOTSPOT_THRESHOLD
): Insight[] {
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();

  for (const file of files) {
    incoming.set(file.id, 0);
    outgoing.set(file.id, 0);
  }

  for (const file of files) {
    let outCount = 0;
    for (const imp of file.imports) {
      if (imp.resolutionStatus === 'resolved' && imp.targetFileId && incoming.has(imp.targetFileId)) {
        outCount += 1;
        incoming.set(imp.targetFileId, (incoming.get(imp.targetFileId) ?? 0) + 1);
      }
    }
    outgoing.set(file.id, outCount);
  }

  const insights: Insight[] = [];

  for (const file of files) {
    const inDeg = incoming.get(file.id) ?? 0;
    const outDeg = outgoing.get(file.id) ?? 0;
    const total = inDeg + outDeg;

    if (inDeg >= threshold || outDeg >= threshold) {
      insights.push({
        id: `insight:hotspot:${file.id}`,
        type: 'dependency-hotspot',
        title: `Dependency hotspot: ${file.name}`,
        description: `${file.path} has ${inDeg} incoming and ${outDeg} outgoing resolved dependencies (${total} total).`,
        severity: inDeg >= threshold * 2 || outDeg >= threshold * 2 ? 'warning' : 'info',
        affectedFileIds: [file.id],
        affectedFilePaths: [file.path],
        primaryFileId: file.id,
        sourceLocation: {
          fileId: file.id,
          filePath: file.path,
          startLine: 1,
          endLine: 1,
        },
        metrics: {
          incoming: inDeg,
          outgoing: outDeg,
          total,
        },
      });
    }
  }

  return insights;
}