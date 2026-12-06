import type { FileRoleType, ImportResolutionStatus } from './file';

export type DependencyEdgeKind = 'resolved' | 'unresolved' | 'circular';

export interface GraphNodePosition {
  x: number;
  y: number;
}

export interface DependencyGraphNode {
  id: string;
  fileId: string;
  label: string;
  filePath: string;
  extension: string;
  roleType: FileRoleType;
  incomingCount: number;
  outgoingCount: number;
  functionCount: number;
  lineCount: number;
  hasCircularEdge: boolean;
  hasUnresolvedImport: boolean;
  position: GraphNodePosition;
}

export interface DependencyGraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  specifier: string;
  importedSymbols: string[];
  resolutionStatus: ImportResolutionStatus;
  kind: DependencyEdgeKind;
  line: number;
}

export interface DependencyGraphData {
  nodes: DependencyGraphNode[];
  edges: DependencyGraphEdge[];
}

export interface CallGraphNode {
  id: string;
  functionId: string;
  label: string;
  fileId: string;
  filePath: string;
  line: number;
  exported: boolean;
  parameters: string[];
  returnType: string | null;
  incomingCallCount: number;
  outgoingCallCount: number;
  position: GraphNodePosition;
}

export interface CallGraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  line: number;
  resolutionStatus: 'resolved-local' | 'resolved-imported' | 'unresolved';
  isUnresolvedTarget: boolean;
}

export interface CallGraphData {
  nodes: CallGraphNode[];
  edges: CallGraphEdge[];
}