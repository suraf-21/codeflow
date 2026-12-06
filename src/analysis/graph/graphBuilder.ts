import type { FunctionInfo, ProjectFile } from '../../types/file';
import type { CallGraphData, DependencyGraphData } from '../../types/graph';
import { buildDependencyGraph } from './dependencyGraph';
import { buildCallGraph } from './callGraph';

export interface ProjectGraphs {
  dependencyGraph: DependencyGraphData;
  callGraph: CallGraphData;
}

export function buildProjectGraphs(
  files: ProjectFile[],
  functions: FunctionInfo[]
): ProjectGraphs {
  return {
    dependencyGraph: buildDependencyGraph(files),
    callGraph: buildCallGraph(functions),
  };
}