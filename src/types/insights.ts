import type { SourceLocationRange } from './file';

export type InsightType =
  | 'circular-dependency'
  | 'potentially-unused-export'
  | 'dependency-hotspot';

export type InsightSeverity = 'warning' | 'info';

export interface Insight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  severity: InsightSeverity;
  affectedFileIds: string[];
  affectedFilePaths: string[];
  primaryFileId: string;
  sourceLocation?: SourceLocationRange;
  metrics?: Record<string, number | string>;
  disclaimer?: string;
}