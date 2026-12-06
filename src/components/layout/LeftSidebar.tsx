import {
  AlertTriangle,
  FolderTree,
  FunctionSquare,
  LayoutGrid,
  Network,
} from 'lucide-react';
import type { ProjectFile } from '../../types/file';
import { useUiStore, type WorkspaceTab } from '../../store/uiStore';
import { FileTree } from '../explorer/FileTree';

interface LeftSidebarProps {
  files: ProjectFile[];
  insightCount: number;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof LayoutGrid;
  shortcut: string;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid, shortcut: 'Ctrl+1' },
  { id: 'explorer', label: 'Project Explorer', icon: FolderTree, shortcut: 'Ctrl+2' },
  { id: 'architecture', label: 'Architecture', icon: Network, shortcut: 'Ctrl+3' },
  { id: 'functions', label: 'Functions', icon: FunctionSquare, shortcut: 'Ctrl+4' },
  { id: 'insights', label: 'Insights', icon: AlertTriangle, shortcut: 'Ctrl+5' },
];

export function LeftSidebar({ files, insightCount }: LeftSidebarProps) {
  const activeTab = useUiStore((s) => s.activeTab);
  const selectedFileId = useUiStore((s) => s.selectedFileId);
  const globalSearch = useUiStore((s) => s.globalSearch);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const selectFile = useUiStore((s) => s.selectFile);

  const filteredFiles = globalSearch.trim()
    ? files.filter(
        (f) =>
          f.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
          f.path.toLowerCase().includes(globalSearch.toLowerCase())
      )
    : files;

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-line bg-sidebar">
      <nav aria-label="Workspace views" className="border-b border-line p-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs transition-colors ${
                isActive
                  ? 'bg-elevated font-medium text-accent'
                  : 'text-ink/80 hover:bg-panel hover:text-ink'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'insights' && insightCount > 0 ? (
                <span className="rounded bg-warn/15 px-1.5 py-0.5 font-mono text-[10px] text-warn">
                  {insightCount}
                </span>
              ) : (
                <span className="font-mono text-[10px] text-muted">{item.shortcut}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Files ({filteredFiles.length})
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <FileTree
          files={filteredFiles}
          selectedFileId={selectedFileId}
          onSelectFile={(fileId) => selectFile(fileId, null)}
        />
      </div>
    </aside>
  );
}