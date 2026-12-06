import { FileArchive, FolderOpen, GitBranch, Play } from 'lucide-react';
import type { ProjectSummaryMeta } from '../../types/project';

interface WelcomeScreenProps {
  canPickFolder: boolean;
  recentProjects: ProjectSummaryMeta[];
  errorMessage: string | null;
  onOpenFolder: () => void;
  onOpenZipClick: () => void;
  onLoadSampleProject: () => void;
  onOpenStoredProject: (projectId: string) => void;
}

export function WelcomeScreen({
  canPickFolder,
  recentProjects,
  errorMessage,
  onOpenFolder,
  onOpenZipClick,
  onLoadSampleProject,
  onOpenStoredProject,
}: WelcomeScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-xl rounded-lg border border-line bg-sidebar p-7">
        <div className="flex items-center gap-2.5 text-accent">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-panel">
            <GitBranch className="h-4 w-4" />
          </span>
          <span className="font-mono text-xs uppercase tracking-wider text-muted">
            CodeFlow Local Static Explorer
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
          Understand your code visually.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Import a JavaScript or TypeScript project and explore how its files and functions connect. All parsing runs locally in your browser without uploading code or executing source files.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded border border-err/50 bg-err/10 px-3 py-2 text-xs text-err"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {canPickFolder && (
            <button
              type="button"
              onClick={onOpenFolder}
              className="flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-canvas hover:bg-accent/90"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Open Project</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenZipClick}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold ${
              canPickFolder
                ? 'border border-line bg-panel text-ink hover:bg-elevated'
                : 'bg-accent text-canvas hover:bg-accent/90'
            }`}
          >
            <FileArchive className="h-4 w-4" />
            <span>Import ZIP</span>
          </button>

          <button
            type="button"
            onClick={onLoadSampleProject}
            className="flex items-center gap-2 rounded-md border border-line bg-canvas px-3.5 py-2 text-xs font-medium text-muted hover:bg-panel hover:text-ink"
          >
            <Play className="h-3.5 w-3.5 text-ok" />
            <span>Try Sample Project</span>
          </button>
        </div>

        {!canPickFolder && (
          <p className="mt-3 text-[11px] text-muted">
            Your browser does not expose the File System Access directory picker; ZIP upload is ready to use.
          </p>
        )}

        {recentProjects.length > 0 && (
          <div className="mt-7 border-t border-line pt-4">
            <p className="text-xs font-medium text-muted">Recent Stored Workspaces</p>
            <div className="mt-2 space-y-1.5">
              {recentProjects.slice(0, 5).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onOpenStoredProject(proj.id)}
                  className="flex w-full items-center justify-between rounded border border-line bg-panel px-3 py-2 text-left text-xs hover:bg-elevated"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono font-medium text-ink">{proj.name}</div>
                    <div className="text-[11px] text-muted">
                      {proj.fileCount} files • {proj.dependencyCount} edges •{' '}
                      {proj.persistContent ? 'source saved' : 'metadata only'}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-accent">Open</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}