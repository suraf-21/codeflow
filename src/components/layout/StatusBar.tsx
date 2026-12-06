import type { ProjectAnalysisStatus } from '../../types/project';

interface StatusBarProps {
  projectName: string;
  fileCount: number;
  dependencyCount: number;
  status: ProjectAnalysisStatus;
}

export function StatusBar({
  projectName,
  fileCount,
  dependencyCount,
  status,
}: StatusBarProps) {
  const statusColor =
    status === 'completed'
      ? 'text-ok'
      : status === 'partial-error' || status === 'failed'
        ? 'text-err'
        : 'text-accent';

  return (
    <footer className="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-line bg-sidebar px-3 font-mono text-[11px] text-muted">
      <div className="flex items-center gap-3 min-w-0">
        <span className="truncate text-ink">{projectName}</span>
        <span>•</span>
        <span>{fileCount} files</span>
        <span>•</span>
        <span>{dependencyCount} dependencies</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`h-1.5 w-1.5 rounded-full bg-current ${statusColor}`} />
        <span className={statusColor}>{status}</span>
      </div>
    </footer>
  );
}