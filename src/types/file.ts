export type SupportedExtension =
  | '.js'
  | '.jsx'
  | '.ts'
  | '.tsx'
  | '.mjs'
  | '.cjs'
  | '.json';

export type FileRoleType =
  | 'source'
  | 'component'
  | 'module'
  | 'config'
  | 'unknown';

export type FileAnalysisStatus =
  | 'pending'
  | 'analyzed'
  | 'warning'
  | 'error'
  | 'skipped';

export interface SourceLocationRange {
  fileId: string;
  filePath: string;
  startLine: number;
  endLine: number;
  startColumn?: number;
}

export interface RawImportItem {
  sourceSpecifier: string;
  importedSymbols: string[];
  isTypeOnly: boolean;
  isDynamic: boolean;
  line: number;
}

export type ImportResolutionStatus =
  | 'resolved'
  | 'unresolved'
  | 'external'
  | 'builtin';

export type ImportRelationshipType =
  | 'static-import'
  | 'dynamic-import'
  | 're-export'
  | 'type-import';

export interface ImportRelationship {
  id: string;
  sourceFileId: string;
  sourceFilePath: string;
  specifier: string;
  targetFileId: string | null;
  targetFilePath: string | null;
  importedSymbols: string[];
  relationshipType: ImportRelationshipType;
  resolutionStatus: ImportResolutionStatus;
  line: number;
  reason?: string;
}

export interface ExportSymbolInfo {
  name: string;
  kind: 'function' | 'class' | 'variable' | 'type' | 'interface' | 're-export' | 'default';
  line: number;
  isTypeOnly: boolean;
}

export interface FunctionCall {
  id: string;
  callerId: string;
  callerName: string;
  calleeName: string;
  calleeId: string | null;
  targetFileId: string | null;
  line: number;
  resolutionStatus: 'resolved-local' | 'resolved-imported' | 'unresolved';
  note?: string;
}

export interface FunctionInfo {
  id: string;
  name: string;
  fileId: string;
  filePath: string;
  kind: 'declaration' | 'arrow' | 'expression' | 'method';
  className?: string;
  startLine: number;
  endLine: number;
  parameters: string[];
  returnType: string | null;
  calls: FunctionCall[];
  exported: boolean;
  async: boolean;
}

export interface ClassInfo {
  id: string;
  name: string;
  fileId: string;
  filePath: string;
  startLine: number;
  endLine: number;
  methods: string[];
  superClass: string | null;
  exported: boolean;
}

export interface FileDiagnostic {
  severity: 'info' | 'warning' | 'error';
  message: string;
  line?: number;
}

export interface RawImportedFile {
  path: string;
  name: string;
  extension: string;
  content: string;
  sizeBytes: number;
}

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  extension: string;
  roleType: FileRoleType;
  content: string;
  lineCount: number;
  sizeBytes: number;
  imports: ImportRelationship[];
  exports: ExportSymbolInfo[];
  functions: FunctionInfo[];
  classes: ClassInfo[];
  diagnostics: FileDiagnostic[];
  analysisStatus: FileAnalysisStatus;
}