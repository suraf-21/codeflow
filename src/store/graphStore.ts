import { create } from 'zustand';
import type { FileRoleType } from '../types/file';
import type { GraphNodePosition } from '../types/graph';

interface GraphState {
  selectedNodeId: string | null;
  selectedFunctionId: string | null;
  roleFilter: FileRoleType | 'all';
  hideUnrelated: boolean;
  graphSearchQuery: string;
  customPositions: Record<string, GraphNodePosition>;
  resetCounter: number;
  setSelectedNodeId: (nodeId: string | null) => void;
  setSelectedFunctionId: (fnId: string | null) => void;
  setRoleFilter: (role: FileRoleType | 'all') => void;
  setHideUnrelated: (hide: boolean) => void;
  setGraphSearchQuery: (q: string) => void;
  setCustomPosition: (nodeId: string, pos: GraphNodePosition) => void;
  setCustomPositions: (positions: Record<string, GraphNodePosition>) => void;
  triggerGraphReset: () => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  selectedNodeId: null,
  selectedFunctionId: null,
  roleFilter: 'all',
  hideUnrelated: false,
  graphSearchQuery: '',
  customPositions: {},
  resetCounter: 0,
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setSelectedFunctionId: (selectedFunctionId) => set({ selectedFunctionId }),
  setRoleFilter: (roleFilter) => set({ roleFilter }),
  setHideUnrelated: (hideUnrelated) => set({ hideUnrelated }),
  setGraphSearchQuery: (graphSearchQuery) => set({ graphSearchQuery }),
  setCustomPosition: (nodeId, pos) =>
    set((state) => ({
      customPositions: {
        ...state.customPositions,
        [nodeId]: pos,
      },
    })),
  setCustomPositions: (customPositions) => set({ customPositions }),
  triggerGraphReset: () =>
    set((state) => ({
      customPositions: {},
      selectedNodeId: null,
      hideUnrelated: false,
      graphSearchQuery: '',
      resetCounter: state.resetCounter + 1,
    })),
}));