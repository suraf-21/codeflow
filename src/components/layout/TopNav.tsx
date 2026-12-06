import { FolderOpen, GitBranch, Search, Settings } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';

interface TopNavProps {
  projectName: string | null;
  onOpenFolder: () => void;
  onOpenZipClick: () => void;
  canPickFolder: boolean;
}

export function TopNav({
  projectName,
  onOpenFolder,
  onOpenZipClick,
  canPickFolder,
}: TopNavProps) {
  const globalSearch = useUiStore((s) => s.globalSearch);
  const setGlobalSearch = useUiStore((s) => s.setGlobalSearch);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-sidebar px-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded border border-line bg-panel text-accent">
            <GitBranch className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-ink">
            CodeFlow
          </span>
        </div>

        {projectName && (
          <>
            <span className="text-line">/</span>
            <span className="max-w-[180px] truncate rounded border border-line bg-panel px-2 py-0.5 font-mono text-xs text-ink">
              {projectName}
            </span>
          </>
        )}
      </div>

      <div className="hidden max-w-xs flex-1 items-center rounded border border-line bg-canvas px-2.5 py-1 md:flex">
        <Search className="mr-2 h-3.5 w-3.5 text-muted" />
        <input
          type="text"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Search files, functions, insights..."
          className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2">
        {canPickFolder && (
          <button
            type="button"
            onClick={onOpenFolder}
            className="flex items-center gap-1.5 rounded border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-elevated"
          >
            <FolderOpen className="h-3.5 w-3.5 text-accent" />
            <span>Open Project</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenZipClick}
          className="rounded bg-accent px-2.5 py-1.5 text-xs font-medium text-canvas hover:bg-accent/90"
        >
          Import ZIP
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          title="Settings and stored projects"
          className="rounded border border-line bg-panel p-1.5 text-muted hover:bg-elevated hover:text-ink"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}