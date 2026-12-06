import { Trash2, X } from 'lucide-react';
import type { ProjectSummaryMeta } from '../../types/project';
import { useProjectStore } from '../../store/projectStore';
import {
  deleteStoredProject,
  listStoredProjects,
  saveWorkspacePreferences,
} from '../../services/storageService';

interface ImportSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStoredProject: (projectId: string) => void;
}

export function ImportSettingsModal({
  isOpen,
  onClose,
  onSelectStoredProject,
}: ImportSettingsModalProps) {
  const recentProjects = useProjectStore((s) => s.recentProjects);
  const currentProject = useProjectStore((s) => s.currentProject);
  const persistSourceByDefault = useProjectStore((s) => s.persistSourceByDefault);
  const hotspotThreshold = useProjectStore((s) => s.hotspotThreshold);
  const setRecentProjects = useProjectStore((s) => s.setRecentProjects);
  const setPersistSourceByDefault = useProjectStore((s) => s.setPersistSourceByDefault);
  const setHotspotThreshold = useProjectStore((s) => s.setHotspotThreshold);
  const clearActiveProject = useProjectStore((s) => s.clearActiveProject);

  if (!isOpen) return null;

  const handleTogglePersist = async (checked: boolean) => {
    setPersistSourceByDefault(checked);
    await saveWorkspacePreferences({
      lastProjectId: currentProject?.id ?? null,
      hotspotThreshold,
      persistSourceByDefault: checked,
    });
  };

  const handleThresholdChange = async (nextVal: number) => {
    const safeVal = Math.max(2, Math.min(25, nextVal));
    setHotspotThreshold(safeVal);
    await saveWorkspacePreferences({
      lastProjectId: currentProject?.id ?? null,
      hotspotThreshold: safeVal,
      persistSourceByDefault,
    });
  };

  const handleDeleteProject = async (proj: ProjectSummaryMeta) => {
    await deleteStoredProject(proj.id);
    const updated = await listStoredProjects();
    setRecentProjects(updated);
    if (currentProject?.id === proj.id) {
      clearActiveProject();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CodeFlow Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-line bg-sidebar p-5">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-sm font-semibold text-ink">
            Workspace Preferences & Local Storage
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded p-1 text-muted hover:bg-panel hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <label className="flex items-start justify-between gap-3 rounded border border-line bg-panel p-3">
            <div>
              <div className="font-medium text-ink">
                Persist imported source text in IndexedDB
              </div>
              <p className="mt-0.5 text-[11px] text-muted">
                Allows restoring full read-only code inspection after reloading without browser folder re-permission prompts. Disable to store graph metadata only.
              </p>
            </div>
            <input
              type="checkbox"
              checked={persistSourceByDefault}
              onChange={(e) => void handleTogglePersist(e.target.checked)}
              className="mt-1 h-4 w-4 accent-accent"
            />
          </label>

          <div className="flex items-center justify-between rounded border border-line bg-panel p-3">
            <div>
              <div className="font-medium text-ink">Dependency Hotspot Threshold</div>
              <p className="mt-0.5 text-[11px] text-muted">
                Flag files with incoming or outgoing dependencies at or above this count.
              </p>
            </div>
            <input
              type="number"
              min={2}
              max={25}
              value={hotspotThreshold}
              onChange={(e) => void handleThresholdChange(Number(e.target.value))}
              className="w-16 rounded border border-line bg-canvas px-2 py-1 text-right font-mono text-ink"
            />
          </div>

          <div>
            <div className="mb-2 font-medium text-muted">
              Stored Projects ({recentProjects.length})
            </div>
            {recentProjects.length === 0 ? (
              <p className="rounded border border-line bg-panel p-3 text-muted">
                No projects stored locally in IndexedDB.
              </p>
            ) : (
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {recentProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between rounded border border-line bg-panel px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStoredProject(proj.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-mono font-medium text-ink hover:text-accent">
                        {proj.name}
                      </div>
                      <div className="text-[11px] text-muted">
                        {proj.fileCount} files • {proj.sourceKind} •{' '}
                        {proj.persistContent ? 'source cached' : 'metadata only'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProject(proj)}
                      title="Remove stored project"
                      className="ml-2 rounded p-1.5 text-muted hover:bg-elevated hover:text-err"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}