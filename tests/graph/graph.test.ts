import { describe, expect, it } from 'vitest';
import { CodeFlowAnalysisWorker } from '../../src/analysis/worker/analysis.worker';
import { SAMPLE_PROJECT_FILES } from '../fixtures/sampleProjectFixture';

describe('End-to-End Analysis Pipeline & Dependency Graph', () => {
  it('analyzes the sample project fixture and builds accurate dependency and call graphs', async () => {
    const worker = new CodeFlowAnalysisWorker();
    const result = await worker.analyzeProject({
      projectId: 'proj:sample',
      projectName: 'sample-project',
      rootPath: 'sample-project',
      rawFiles: SAMPLE_PROJECT_FILES,
    });

    // package.json is skipped from graph nodes; 5 source files become graph nodes
    expect(result.dependencyGraph.nodes).toHaveLength(5);

    const edgePairs = result.dependencyGraph.edges.map(
      (e) => `${e.source.replace('file:', '')}->${e.target.replace('file:', '')}`
    );

    expect(edgePairs).toContain('src/App.tsx->src/components/Header.tsx');
    expect(edgePairs).toContain('src/App.tsx->src/hooks/useUser.ts');
    expect(edgePairs).toContain('src/hooks/useUser.ts->src/services/userService.ts');
    expect(edgePairs).toContain('src/services/userService.ts->src/utils/formatDate.ts');

    const callEdges = result.callGraph.edges.map((e) => e.label);
    expect(callEdges).toContain('useUser()');
    expect(callEdges).toContain('fetchUserProfile()');
    expect(callEdges).toContain('formatDate()');
  });
});