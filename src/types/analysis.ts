import type { ProjectFile, RawImportedFile } from './file';
import type { Insight } from './insights';
import type { DependencyGraphData, CallGraphData } from './graph';

export interface CompilerPathConfig {
  baseUrl?: string;
  paths?: Record<string, string[]>;
}

export interface AnalysisProgressEvent {
  stage: 'reading' | 'parsing' | 'resolving' | 'graphing' | 'insights' | 'done';
  current: number;
  total: number;
  currentFile?: string;
  message: string;
}

export interface AnalysisInputPayload {
  projectId: string;
  projectName: string;
  rootPath: string;
  rawFiles: RawImportedFile[];
  pathConfig?: CompilerPathConfig;
  hotspotThreshold?: number;
}

export interface AnalysisResultPayload {
  files: ProjectFile[];
  dependencies: ProjectFile['imports'];
  functions: ProjectFile['functions'];
  dependencyGraph: DependencyGraphData;
  callGraph: CallGraphData;
  insights: Insight[];
  folderCount: number;
  analyzedAt: string;
}