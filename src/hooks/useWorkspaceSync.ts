import { useEffect, useState } from 'react';
import {
  listStoredProjects,
  loadGraphLayout,
  loadProjectFromStorage,
  loadWorkspacePreferences,
} from '../services/storageService';
import { useProjectStore } from '../store/projectStore';
import { useGraphStore } from '../store/graphStore';
import { useUiStore } from '../store/uiStore';

export function useWorkspaceSync() {
  const [hydrated, setHydrated] = useState(false);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const setRecentProjects = useProjectStore((s) => s.setRecentProjects);
  const setPersistSourceByDefault = useProjectStore((s) => s.setPersistSourceByDefault);
  const setHotspotThreshold = useProjectStore((s) => s.setHotspotThreshold);
  const setCustomPositions = useGraphStore((s) => s.setCustomPositions);
  const selectFile = useUiStore((s) => s.selectFile);

  useEffect(() => {
    let active = true;

    async function init() {
      const [recent, prefs] = await Promise.all([
        listStoredProjects(),
        loadWorkspacePreferences(),
      ]);
      if (!active) return;

      setRecentProjects(recent);
      setPersistSourceByDefault(prefs.persistSourceByDefault);
      setHotspotThreshold(prefs.hotspotThreshold);

      if (prefs.lastProjectId) {
        const stored = await loadProjectFromStorage(prefs.lastProjectId);
        if (active && stored) {
          setCurrentProject(stored);
          const firstFile = stored.files.find((f) => f.analysisStatus !== 'skipped') ?? stored.files[0];
          if (firstFile) {
            selectFile(firstFile.id, null);
          }
          const savedLayout = await loadGraphLayout(stored.id);
          if (active && savedLayout) {
            setCustomPositions(savedLayout);
          }
        }
      }

      if (active) {
        setHydrated(true);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [
    selectFile,
    setCurrentProject,
    setCustomPositions,
    setHotspotThreshold,
    setPersistSourceByDefault,
    setRecentProjects,
  ]);

  return { hydrated };
}