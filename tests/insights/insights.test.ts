import { describe, expect, it } from 'vitest';
import { detectCircularDependencies } from '../../src/analysis/insights/circularDependencies';
import { detectPotentiallyUnusedExports } from '../../src/analysis/insights/unusedExports';
import { detectDependencyHotspots } from '../../src/analysis/insights/dependencyHotspots';
import type { ProjectFile } from '../../src/types/file';

function createFile(
  path: string,
  targets: string[],
  exportsList: Array<{ name: string; line: number }> = [],
  importedSymbolsByTarget: Record<string, string[]> = {}
): ProjectFile {
  const id = `file:${path}`;
  return {
    id,
    path,
    name: path.split('/').pop() ?? path,
    extension: '.ts',
    roleType: 'module',
    content: '',
    lineCount: 20,
    sizeBytes: 200,
    imports: targets.map((t, i) => ({
      id: `${id}:imp:${i}`,
      sourceFileId: id,
      sourceFilePath: path,
      specifier: t,
      targetFileId: `file:${t}`,
      targetFilePath: t,
      importedSymbols: importedSymbolsByTarget[t] ?? [],
      relationshipType: 'static-import',
      resolutionStatus: 'resolved',
      line: i + 1,
    })),
    exports: exportsList.map((e) => ({
      name: e.name,
      kind: 'function',
      line: e.line,
      isTypeOnly: false,
    })),
    functions: [],
    classes: [],
    diagnostics: [],
    analysisStatus: 'analyzed',
  };
}

describe('Architectural Insights', () => {
  it('detects circular dependencies safely without infinite recursion', () => {
    const fileA = createFile('src/a.ts', ['src/b.ts']);
    const fileB = createFile('src/b.ts', ['src/a.ts']);

    const insights = detectCircularDependencies([fileA, fileB]);
    expect(insights).toHaveLength(1);
    expect(insights[0]?.type).toBe('circular-dependency');
    expect(insights[0]?.affectedFilePaths).toEqual(['src/a.ts', 'src/b.ts']);
  });

  it('flags potentially unused exports with clear disclaimer', () => {
    const utils = createFile(
      'src/utils.ts',
      [],
      [
        { name: 'usedFn', line: 1 },
        { name: 'orphanFn', line: 5 },
      ]
    );
    const consumer = createFile('src/consumer.ts', ['src/utils.ts'], [], {
      'src/utils.ts': ['usedFn'],
    });

    const insights = detectPotentiallyUnusedExports([utils, consumer]);
    expect(insights).toHaveLength(1);
    expect(insights[0]?.title).toContain('orphanFn');
    expect(insights[0]?.disclaimer).toContain('Potential finding only');
  });

  it('detects dependency hotspots exceeding threshold', () => {
    const hub = createFile('src/hub.ts', ['src/1.ts', 'src/2.ts', 'src/3.ts', 'src/4.ts']);
    const d1 = createFile('src/1.ts', []);
    const d2 = createFile('src/2.ts', []);
    const d3 = createFile('src/3.ts', []);
    const d4 = createFile('src/4.ts', []);

    const insights = detectDependencyHotspots([hub, d1, d2, d3, d4], 4);
    expect(insights).toHaveLength(1);
    expect(insights[0]?.primaryFileId).toBe('file:src/hub.ts');
  });
});