import { create } from 'zustand';

export type WorkspaceTab =
  | 'overview'
  | 'explorer'
  | 'architecture'
  | 'functions'
  | 'insights';

interface UiState {
  activeTab: WorkspaceTab;
  selectedFileId: string | null;
  targetLine: number | null;
  globalSearch: string;
  isSettingsOpen: boolean;
  leftSidebarOpen: boolean;
  rightInspectorOpen: boolean;
  mobilePanel: 'workspace' | 'inspector';
  setActiveTab: (tab: WorkspaceTab) => void;
  selectFile: (fileId: string | null, line?: number | null) => void;
  setTargetLine: (line: number | null) => void;
  setGlobalSearch: (query: string) => void;
  setSettingsOpen: (open: boolean) => void;
  setLeftSidebarOpen: (open: boolean) => void;
  setRightInspectorOpen: (open: boolean) => void;
  setMobilePanel: (panel: 'workspace' | 'inspector') => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeTab: 'architecture',
  selectedFileId: null,
  targetLine: null,
  globalSearch: '',
  isSettingsOpen: false,
  leftSidebarOpen: true,
  rightInspectorOpen: true,
  mobilePanel: 'workspace',
  setActiveTab: (activeTab) => set({ activeTab, mobilePanel: 'workspace' }),
  selectFile: (selectedFileId, line = null) =>
    set({
      selectedFileId,
      targetLine: line,
      mobilePanel: selectedFileId ? 'inspector' : 'workspace',
    }),
  setTargetLine: (targetLine) => set({ targetLine }),
  setGlobalSearch: (globalSearch) => set({ globalSearch }),
  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
  setLeftSidebarOpen: (leftSidebarOpen) => set({ leftSidebarOpen }),
  setRightInspectorOpen: (rightInspectorOpen) => set({ rightInspectorOpen }),
  setMobilePanel: (mobilePanel) => set({ mobilePanel }),
}));