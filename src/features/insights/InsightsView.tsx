import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { Insight, InsightType } from '../../types/insights';
import { useGraphStore } from '../../store/graphStore';
import { useUiStore } from '../../store/uiStore';
import { EmptyState } from '../../components/common/EmptyState';

interface InsightsViewProps {
  insights: Insight[];
}

export function InsightsView({ insights }: InsightsViewProps) {
  const [filterType, setFilterType] = useState<InsightType | 'all'>('all');
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);
  const selectFile = useUiStore((s) => s.selectFile);
  const setActiveTab = useUiStore((s) => s.setActiveTab);

  const visible = useMemo(() => {
    if (filterType === 'all') return insights;
    return insights.filter((i) => i.type === filterType);
  }, [insights, filterType]);

  if (insights.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-5 w-5 text-ok" />}
        title="No basic architectural issues detected."
        description="No circular file imports, potentially unused exports, or high-degree dependency hotspots were found."
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sidebar px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <AlertTriangle className="h-4 w-4 text-warn" />
          <span className="font-medium text-ink">
            Static Architectural Insights ({visible.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              ['all', 'All'],
              ['circular-dependency', 'Circular Dependencies'],
              ['potentially-unused-export', 'Potentially Unused Exports'],
              ['dependency-hotspot', 'Dependency Hotspots'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilterType(value)}
              className={`rounded px-2.5 py-1 text-xs ${
                filterType === value
                  ? 'bg-elevated font-medium text-accent'
                  : 'bg-panel text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-2.5">
        {visible.map((insight) => (
          <div
            key={insight.id}
            className="rounded border border-line bg-panel p-3.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                    insight.severity === 'warning'
                      ? 'bg-warn/15 text-warn'
                      : 'bg-accent/15 text-accent'
                  }`}
                >
                  {insight.severity}
                </span>
                <span className="font-mono text-[11px] text-muted">
                  {insight.type}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(insight.primaryFileId);
                  selectFile(
                    insight.primaryFileId,
                    insight.sourceLocation?.startLine ?? null
                  );
                  setActiveTab('architecture');
                }}
                className="flex items-center gap-1 rounded border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-accent hover:bg-elevated"
              >
                <span>Inspect in Graph</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <h3 className="mt-2 text-sm font-medium text-ink">{insight.title}</h3>
            <p className="mt-1 text-xs text-muted">{insight.description}</p>

            {insight.disclaimer && (
              <p className="mt-1.5 font-mono text-[11px] text-muted/90">
                Note: {insight.disclaimer}
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {insight.affectedFilePaths.map((path, idx) => (
                <button
                  key={`${path}-${idx}`}
                  type="button"
                  onClick={() => {
                    const targetId = insight.affectedFileIds[idx] ?? insight.primaryFileId;
                    selectFile(targetId, insight.sourceLocation?.startLine ?? null);
                  }}
                  className="rounded bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink hover:text-accent"
                >
                  {path}
                  {insight.sourceLocation?.startLine ? `:${insight.sourceLocation.startLine}` : ''}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}