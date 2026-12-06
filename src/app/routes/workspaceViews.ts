import type { WorkspaceTab } from '../../store/uiStore';

export const WORKSPACE_VIEW_LABELS: Record<WorkspaceTab, string> = {
  overview: 'Overview',
  explorer: 'Project Explorer',
  architecture: 'Architecture',
  functions: 'Functions',
  insights: 'Insights',
};