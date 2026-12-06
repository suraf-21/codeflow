import { create } from 'zustand';
import type { AnalysisProgressEvent } from '../types/analysis';
import type { Project, ProjectSummaryMeta } from '../types/project';

interface ProjectState {
  currentProject: Project | null;
  recentProjects: ProjectSummaryMeta[];
  progress: AnalysisProgressEvent | null;
  importWarnings: string[];
  persistSourceByDefault: boolean;
  hotspotThreshold: number;
  setCurrentProject: (project: Project | null) => void;
  setRecentProjects: (projects: ProjectSummaryMeta[]) => void;
  setProgress: (progress: AnalysisProgressEvent | null) => void;
  setImportWarnings: (warnings: string[]) => void;
  setPersistSourceByDefault: (value: boolean) => void;
  setHotspotThreshold: (value: number) => void;
  clearActiveProject: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  currentProject: null,
  recentProjects: [],
  progress: null,
  importWarnings: [],
  persistSourceByDefault: true,
  hotspotThreshold: 4,
  setCurrentProject: (project) => set({ currentProject: project }),
  setRecentProjects: (projects) => set({ recentProjects: projects }),
  setProgress: (progress) => set({ progress }),
  setImportWarnings: (warnings) => set({ importWarnings: warnings }),
  setPersistSourceByDefault: (value) => set({ persistSourceByDefault: value }),
  setHotspotThreshold: (value) => set({ hotspotThreshold: value }),
  clearActiveProject: () =>
    set({
      currentProject: null,
      progress: null,
      importWarnings: [],
    }),
}));