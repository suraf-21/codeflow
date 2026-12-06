import { AlertTriangle, X } from 'lucide-react';

interface ErrorBannerProps {
  title?: string;
  message: string;
  onDismiss?: () => void;
  onRetry?: () => void;
}

export function ErrorBanner({
  title = 'Notice',
  message,
  onDismiss,
  onRetry,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 border-b border-err/40 bg-err/10 px-4 py-2.5 text-xs text-ink"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-err" />
        <div>
          <span className="font-semibold text-err">{title}: </span>
          <span className="text-ink/90">{message}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded border border-line bg-panel px-2 py-1 text-[11px] font-medium text-ink hover:bg-elevated"
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="rounded p-1 text-muted hover:bg-elevated hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}