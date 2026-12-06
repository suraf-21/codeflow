import type { ProjectFile } from '../../types/file';
import type { Insight } from '../../types/insights';

export function detectPotentiallyUnusedExports(files: ProjectFile[]): Insight[] {
  const referencedSymbolsByTargetFile = new Map<string, Set<string>>();
  const allImportedSymbolNames = new Set<string>();

  for (const file of files) {
    for (const imp of file.imports) {
      for (const sym of imp.importedSymbols) {
        allImportedSymbolNames.add(sym);
      }
      if (imp.resolutionStatus === 'resolved' && imp.targetFileId) {
        if (!referencedSymbolsByTargetFile.has(imp.targetFileId)) {
          referencedSymbolsByTargetFile.set(imp.targetFileId, new Set<string>());
        }
        const targetSet = referencedSymbolsByTargetFile.get(imp.targetFileId)!;
        for (const sym of imp.importedSymbols) {
          targetSet.add(sym);
        }
      }
    }
  }

  const insights: Insight[] = [];

  for (const file of files) {
    if (file.exports.length === 0) continue;
    const referencedInFile = referencedSymbolsByTargetFile.get(file.id) ?? new Set<string>();
    const hasStarOrDefaultImport =
      referencedInFile.has('*') || referencedInFile.has('default');

    if (hasStarOrDefaultImport) continue;

    for (const exp of file.exports) {
      if (exp.name === '*') continue;
      const isDirectlyReferenced =
        referencedInFile.has(exp.name) || allImportedSymbolNames.has(exp.name);

      if (!isDirectlyReferenced) {
        insights.push({
          id: `insight:unused-export:${file.id}:${exp.name}:${exp.line}`,
          type: 'potentially-unused-export',
          title: `Potentially unused export: ${exp.name}`,
          description: `"${exp.name}" (${exp.kind}) is exported from ${file.path} with no detected internal references in analyzed files.`,
          severity: 'info',
          affectedFileIds: [file.id],
          affectedFilePaths: [file.path],
          primaryFileId: file.id,
          sourceLocation: {
            fileId: file.id,
            filePath: file.path,
            startLine: exp.line,
            endLine: exp.line,
          },
          disclaimer:
            'Potential finding only: external consumers, entry points, or dynamic imports may use this symbol.',
        });
      }
    }
  }

  return insights;
}