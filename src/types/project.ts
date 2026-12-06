import type { ProjectFile } from './file';
import type { Insight } from './insights';
import type { DependencyGraphData, CallGraphData } from './graph';

export type ImportSourceKind = 'folder' | 'zip' | 'sample';

export type ProjectAnalysisStatus =
  | 'idle'
  | 'importing'
  | 'analyzing'
  | 'completed'
  | 'partial-error'
  | 'failed';

export interface ProjectSummaryMeta {
  id: string;
  name: string;
  rootPath: string;
  sourceKind: ImportSourceKind;
  importedAt: string;
  lastAnalyzedAt: string | null;
  fileCount: number;
  folderCount: number;
  dependencyCount: number;
  functionCount: number;
  insightCount: number;
  persistContent: boolean;
}

export interface Project {
  id: string;
  name: string;
  rootPath: string;
  sourceKind: ImportSourceKind;
  files: ProjectFile[];
  dependencies: ProjectFile['imports'];
  functions: ProjectFile['functions'];
  dependencyGraph: DependencyGraphData;
  callGraph: CallGraphData;
  insights: Insight[];
  importedAt: string;
  lastAnalyzedAt: string | null;
  analysisStatus: ProjectAnalysisStatus;
  errorMessage: string | null;
  persistContent: boolean;
}