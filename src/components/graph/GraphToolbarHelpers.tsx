import { Maximize2 } from 'lucide-react';

export function FitViewIcon({ onFit }: { onFit: () => void }) {
  return (
    <button
      type="button"
      onClick={onFit}
      title="Fit graph to view"
      className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-elevated"
    >
      <Maximize2 className="h-3.5 w-3.5 text-accent" />
      <span>Fit View</span>
    </button>
  );
}