import { Network, RotateCcw, Search } from 'lucide-react';
import type { DependencyGraphData } from '../../types/graph';
import type { FileRoleType } from '../../types/file';
import { useGraphStore } from '../../store/graphStore';
import { DependencyGraphView } from '../../components/graph/DependencyGraphView';
import { EmptyState } from '../../components/common/EmptyState';

interface ArchitectureViewProps {
  projectId: string;
  graph: DependencyGraphData;
}

export function ArchitectureView({ projectId, graph }: ArchitectureViewProps) {
  const roleFilter = useGraphStore((s) => s.roleFilter);
  const hideUnrelated = useGraphStore((s) => s.hideUnrelated);
  const graphSearchQuery = useGraphStore((s) => s.graphSearchQuery);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const setRoleFilter = useGraphStore((s) => s.setRoleFilter);
  const setHideUnrelated = useGraphStore((s) => s.setHideUnrelated);
  const setGraphSearchQuery = useGraphStore((s) => s.setGraphSearchQuery);
  const triggerGraphReset = useGraphStore((s) => s.triggerGraphReset);

  if (graph.nodes.length === 0) {
    return (
      <EmptyState
        icon={<Network className="h-5 w-5" />}
        title="No dependencies found."
        description="Try analyzing another project or check supported file types (.js, .jsx, .ts, .tsx, .mjs, .cjs)."
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sidebar px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded border border-line bg-canvas px-2 py-1">
            <Search className="mr-1.5 h-3.5 w-3.5 text-muted" />
            <input
              type="text"
              value={graphSearchQuery}
              onChange={(e) => setGraphSearchQuery(e.target.value)}
              placeholder="Find node in graph..."
              className="w-40 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter nodes by file type"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as FileRoleType | 'all')}
            className="rounded border border-line bg-panel px-2 py-1 text-xs text-ink focus:outline-none"
          >
            <option value="all">All file types</option>
            <option value="component">Components (.tsx/.jsx)</option>
            <option value="module">Modules (.ts/.js)</option>
            <option value="config">Config files</option>
          </select>

          <label className="flex cursor-pointer items-center gap-1.5 rounded border border-line bg-panel px-2.5 py-1 text-xs text-ink">
            <input
              type="checkbox"
              checked={hideUnrelated}
              disabled={!selectedNodeId}
              onChange={(e) => setHideUnrelated(e.target.checked)}
              className="accent-accent"
            />
            <span className={!selectedNodeId ? 'text-muted' : ''}>
              Hide unrelated
            </span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 font-mono text-[11px] text-muted sm:flex">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-accent" /> resolved
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-warn" /> circular
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-err" /> unresolved
            </span>
          </div>

          <button
            type="button"
            onClick={triggerGraphReset}
            className="flex items-center gap-1 rounded border border-line bg-panel px-2.5 py-1 text-xs text-ink hover:bg-elevated"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <DependencyGraphView projectId={projectId} graph={graph} />
      </div>
    </div>
  );
}