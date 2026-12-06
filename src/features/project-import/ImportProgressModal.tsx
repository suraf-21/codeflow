import { Loader2 } from 'lucide-react';
import type { AnalysisProgressEvent } from '../../types/analysis';

interface ImportProgressModalProps {
  progress: AnalysisProgressEvent | null;
}

export function ImportProgressModal({ progress }: ImportProgressModalProps) {
  if (!progress || progress.stage === 'done') return null;

  const pct =
    progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : 15;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Analyzing project"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-line bg-panel p-5">
        <div className="flex items-center gap-2.5">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <h2 className="text-sm font-semibold text-ink">
            Analyzing Codebase ({progress.stage})
          </h2>
        </div>

        <p className="mt-2 truncate font-mono text-xs text-muted">
          {progress.message}
        </p>

        <div className="mt-3 h-2 w-full overflow-hidden rounded bg-canvas">
          <div
            className="h-full bg-accent transition-all duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-2 flex justify-between font-mono text-[11px] text-muted">
          <span>
            {progress.current} / {progress.total}
          </span>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}