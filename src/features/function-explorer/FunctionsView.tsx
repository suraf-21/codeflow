import { useMemo, useState } from 'react';
import { FunctionSquare, Search } from 'lucide-react';
import type { FunctionInfo } from '../../types/file';
import type { CallGraphData } from '../../types/graph';
import { useGraphStore } from '../../store/graphStore';
import { useUiStore } from '../../store/uiStore';
import { FunctionCallGraphView } from '../../components/graph/FunctionCallGraphView';
import { EmptyState } from '../../components/common/EmptyState';

interface FunctionsViewProps {
  functions: FunctionInfo[];
  callGraph: CallGraphData;
}

export function FunctionsView({ functions, callGraph }: FunctionsViewProps) {
  const [query, setQuery] = useState('');
  const selectedFunctionId = useGraphStore((s) => s.selectedFunctionId);
  const setSelectedFunctionId = useGraphStore((s) => s.setSelectedFunctionId);
  const selectFile = useUiStore((s) => s.selectFile);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return functions;
    return functions.filter(
      (fn) =>
        fn.name.toLowerCase().includes(q) ||
        fn.filePath.toLowerCase().includes(q) ||
        (fn.className && fn.className.toLowerCase().includes(q))
    );
  }, [functions, query]);

  if (functions.length === 0) {
    return (
      <EmptyState
        icon={<FunctionSquare className="h-5 w-5" />}
        title="No functions detected in this project."
        description="CodeFlow extracts function declarations, arrow functions, function expressions, and class methods from supported JS/TS files."
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sidebar px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <FunctionSquare className="h-4 w-4 text-ok" />
          <span className="font-medium text-ink">
            Functions ({filtered.length})
          </span>
          <span className="hidden text-muted sm:inline">
            • Static call resolution (dynamic/callback calls marked unresolved)
          </span>
        </div>

        <div className="flex items-center rounded border border-line bg-canvas px-2.5 py-1">
          <Search className="mr-1.5 h-3.5 w-3.5 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search functions..."
            className="w-44 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
          />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <div className="overflow-y-auto border-r border-line p-2 lg:col-span-5">
          <div className="space-y-1">
            {filtered.map((fn) => {
              const isSelected = fn.id === selectedFunctionId;
              return (
                <button
                  key={fn.id}
                  type="button"
                  onClick={() => {
                    setSelectedFunctionId(fn.id);
                    selectFile(fn.fileId, fn.startLine);
                  }}
                  className={`w-full rounded border px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'border-ok bg-elevated'
                      : 'border-transparent bg-panel/60 hover:border-line hover:bg-panel'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono font-semibold text-ink">
                      {fn.className ? `${fn.className}.` : ''}
                      {fn.name}({fn.parameters.join(', ')})
                    </span>
                    {fn.exported && (
                      <span className="shrink-0 rounded bg-ok/15 px-1.5 py-0.5 font-mono text-[10px] text-ok">
                        export
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-muted">
                    <span className="truncate">{fn.filePath}</span>
                    <span className="ml-2 shrink-0">L{fn.startLine}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-[280px] lg:col-span-7">
          <FunctionCallGraphView callGraph={callGraph} searchQuery={query} />
        </div>
      </div>
    </div>
  );
}