import { describe, expect, it } from 'vitest';
import { buildProjectFileIndex, resolveFileImports } from '../../src/analysis/resolver/moduleResolver';
import { buildSymbolIndexes, resolveFileFunctionCalls } from '../../src/analysis/resolver/symbolResolver';
import type { ProjectFile } from '../../src/types/file';

function makeStubFile(path: string, extra?: Partial<ProjectFile>): ProjectFile {
  const name = path.split('/').pop() ?? path;
  return {
    id: `file:${path}`,
    path,
    name,
    extension: '.ts',
    roleType: 'module',
    content: '',
    lineCount: 10,
    sizeBytes: 100,
    imports: [],
    exports: [],
    functions: [],
    classes: [],
    diagnostics: [],
    analysisStatus: 'analyzed',
    ...extra,
  };
}

describe('Module & Symbol Resolvers', () => {
  it('resolves relative imports, index files, path aliases, external packages, and unresolved imports', () => {
    const files = [
      makeStubFile('src/App.tsx'),
      makeStubFile('src/utils/index.ts'),
      makeStubFile('src/services/userService.ts'),
    ];
    const index = buildProjectFileIndex(files);

    const resolved = resolveFileImports(
      'file:src/App.tsx',
      'src/App.tsx',
      [
        { sourceSpecifier: './utils', importedSymbols: ['format'], isTypeOnly: false, isDynamic: false, line: 1 },
        { sourceSpecifier: '@/services/userService', importedSymbols: ['getUser'], isTypeOnly: false, isDynamic: false, line: 2 },
        { sourceSpecifier: 'react', importedSymbols: ['useEffect'], isTypeOnly: false, isDynamic: false, line: 3 },
        { sourceSpecifier: './missingFile', importedSymbols: ['x'], isTypeOnly: false, isDynamic: false, line: 4 },
      ],
      index,
      {
        baseUrl: '.',
        paths: {
          '@/*': ['src/*'],
        },
      }
    );

    expect(resolved[0]?.resolutionStatus).toBe('resolved');
    expect(resolved[0]?.targetFilePath).toBe('src/utils/index.ts');

    expect(resolved[1]?.resolutionStatus).toBe('resolved');
    expect(resolved[1]?.targetFilePath).toBe('src/services/userService.ts');

    expect(resolved[2]?.resolutionStatus).toBe('external');
    expect(resolved[2]?.targetFileId).toBeNull();

    expect(resolved[3]?.resolutionStatus).toBe('unresolved');
    expect(resolved[3]?.targetFileId).toBeNull();
  });

  it('resolves local and imported function calls conservatively', () => {
    const helperFile = makeStubFile('src/helper.ts', {
      functions: [
        {
          id: 'file:src/helper.ts:fn:validate:1',
          name: 'validate',
          fileId: 'file:src/helper.ts',
          filePath: 'src/helper.ts',
          kind: 'declaration',
          startLine: 1,
          endLine: 3,
          parameters: [],
          returnType: 'boolean',
          calls: [],
          exported: true,
          async: false,
        },
      ],
    });

    const mainFile = makeStubFile('src/main.ts', {
      imports: [
        {
          id: 'imp1',
          sourceFileId: 'file:src/main.ts',
          sourceFilePath: 'src/main.ts',
          specifier: './helper',
          targetFileId: 'file:src/helper.ts',
          targetFilePath: 'src/helper.ts',
          importedSymbols: ['validate'],
          relationshipType: 'static-import',
          resolutionStatus: 'resolved',
          line: 1,
        },
      ],
      functions: [
        {
          id: 'file:src/main.ts:fn:run:3',
          name: 'run',
          fileId: 'file:src/main.ts',
          filePath: 'src/main.ts',
          kind: 'declaration',
          startLine: 3,
          endLine: 7,
          parameters: [],
          returnType: null,
          exported: true,
          async: false,
          calls: [
            {
              id: 'c1',
              callerId: 'file:src/main.ts:fn:run:3',
              callerName: 'run',
              calleeName: 'validate',
              calleeId: null,
              targetFileId: null,
              line: 4,
              resolutionStatus: 'unresolved',
            },
            {
              id: 'c2',
              callerId: 'file:src/main.ts:fn:run:3',
              callerName: 'run',
              calleeName: 'unknownDynamicCall',
              calleeId: null,
              targetFileId: null,
              line: 5,
              resolutionStatus: 'unresolved',
            },
          ],
        },
      ],
    });

    const indexes = buildSymbolIndexes([helperFile, mainFile]);
    const resolvedFns = resolveFileFunctionCalls(mainFile, indexes);

    expect(resolvedFns[0]?.calls[0]?.resolutionStatus).toBe('resolved-imported');
    expect(resolvedFns[0]?.calls[0]?.calleeId).toBe('file:src/helper.ts:fn:validate:1');
    expect(resolvedFns[0]?.calls[1]?.resolutionStatus).toBe('unresolved');
  });
});