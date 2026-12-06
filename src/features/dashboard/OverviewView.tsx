import { AlertTriangle, FileCode2, FunctionSquare, Network } from 'lucide-react';
import type { Project } from '../../types/project';
import { useUiStore } from '../../store/uiStore';
import { useGraphStore } from '../../store/graphStore';

interface OverviewViewProps {
  project: Project;
}

export function OverviewView({ project }: OverviewViewProps) {
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const selectFile = useUiStore((s) => s.selectFile);
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);

  const unresolvedImports = project.dependencies.filter(
    (d) => d.resolutionStatus === 'unresolved'
  ).length;

  const topConnected = [...project.dependencyGraph.nodes]
    .sort((a, b) => b.incomingCount + b.outgoingCount - (a.incomingCount + a.outgoingCount))
    .slice(0, 6);

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink">{project.name}</h2>
        <p className="mt-0.5 font-mono text-xs text-muted">
          Source: {project.sourceKind} • Root: {project.rootPath}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-line bg-panel p-3.5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Analyzed Files</span>
            <FileCode2 className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-ink">
            {project.files.length}
          </div>
        </div>

        <div className="rounded border border-line bg-panel p-3.5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Dependencies</span>
            <Network className="h-4 w-4 text-ok" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-ink">
            {project.dependencyGraph.edges.length}
          </div>
          {unresolvedImports > 0 && (
            <div className="mt-1 font-mono text-[11px] text-warn">
              {unresolvedImports} unresolved
            </div>
          )}
        </div>

        <div className="rounded border border-line bg-panel p-3.5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Functions</span>
            <FunctionSquare className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-ink">
            {project.functions.length}
          </div>
        </div>

        <div className="rounded border border-line bg-panel p-3.5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Insights</span>
            <AlertTriangle className="h-4 w-4 text-warn" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-ink">
            {project.insights.length}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded border border-line bg-panel p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Most Connected Files
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('architecture')}
              className="text-xs text-accent hover:underline"
            >
              Open Dependency Graph
            </button>
          </div>
          <div className="mt-3 space-y-1.5">
            {topConnected.map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => {
                  setSelectedNodeId(node.id);
                  selectFile(node.fileId, null);
                  setActiveTab('architecture');
                }}
                className="flex w-full items-center justify-between rounded bg-canvas px-3 py-2 text-left text-xs hover:bg-elevated"
              >
                <span className="truncate font-mono text-ink">{node.filePath}</span>
                <span className="ml-2 shrink-0 font-mono text-[11px] text-muted">
                  in:{node.incomingCount} out:{node.outgoingCount}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded border border-line bg-panel p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Architectural Insights
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('insights')}
              className="text-xs text-accent hover:underline"
            >
              View All ({project.insights.length})
            </button>
          </div>
          {project.insights.length === 0 ? (
            <p className="mt-3 text-xs text-muted">
              No circular dependencies, unused exports, or hotspots exceeded thresholds.
            </p>
          ) : (
            <div className="mt-3 space-y-1.5">
              {project.insights.slice(0, 6).map((insight) => (
                <button
                  key={insight.id}
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(insight.primaryFileId);
                    selectFile(insight.primaryFileId, insight.sourceLocation?.startLine ?? null);
                    setActiveTab('insights');
                  }}
                  className="flex w-full items-center justify-between rounded bg-canvas px-3 py-2 text-left text-xs hover:bg-elevated"
                >
                  <span className="truncate text-ink">{insight.title}</span>
                  <span
                    className={`ml-2 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      insight.severity === 'warning'
                        ? 'bg-warn/15 text-warn'
                        : 'bg-accent/15 text-accent'
                    }`}
                  >
                    {insight.severity}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}