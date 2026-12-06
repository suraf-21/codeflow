import { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, FileCode2, FunctionSquare } from 'lucide-react';
import type { FunctionInfo, ProjectFile } from '../../types/file';
import type { DependencyGraphData } from '../../types/graph';
import { useGraphStore } from '../../store/graphStore';
import { useUiStore } from '../../store/uiStore';
import { CodeInspectorEditor } from '../editor/CodeInspectorEditor';

interface RightInspectorProps {
  files: ProjectFile[];
  functions: FunctionInfo[];
  dependencyGraph: DependencyGraphData;
}

export function RightInspector({
  files,
  functions,
  dependencyGraph,
}: RightInspectorProps) {
  const selectedFileId = useUiStore((s) => s.selectedFileId);
  const targetLine = useUiStore((s) => s.targetLine);
  const selectFile = useUiStore((s) => s.selectFile);
  const selectedFunctionId = useGraphStore((s) => s.selectedFunctionId);
  const setSelectedFunctionId = useGraphStore((s) => s.setSelectedFunctionId);

  const selectedFunction = useMemo(
    () => functions.find((f) => f.id === selectedFunctionId) ?? null,
    [functions, selectedFunctionId]
  );

  const selectedFile = useMemo(() => {
    if (selectedFileId) {
      return files.find((f) => f.id === selectedFileId) ?? null;
    }
    if (selectedFunction) {
      return files.find((f) => f.id === selectedFunction.fileId) ?? null;
    }
    return null;
  }, [files, selectedFileId, selectedFunction]);

  const incomingCalls = useMemo(() => {
    if (!selectedFunction) return [];
    const results: Array<{ callerName: string; filePath: string; line: number; fileId: string }> = [];
    for (const fn of functions) {
      for (const call of fn.calls) {
        if (call.calleeId === selectedFunction.id) {
          results.push({
            callerName: fn.name,
            filePath: fn.filePath,
            line: call.line,
            fileId: fn.fileId,
          });
        }
      }
    }
    return results;
  }, [functions, selectedFunction]);

  const depCounts = useMemo(() => {
    if (!selectedFile) return { incoming: 0, outgoing: 0 };
    const node = dependencyGraph.nodes.find((n) => n.fileId === selectedFile.id);
    return {
      incoming: node?.incomingCount ?? 0,
      outgoing: node?.outgoingCount ?? 0,
    };
  }, [dependencyGraph.nodes, selectedFile]);

  if (!selectedFile && !selectedFunction) {
    return (
      <aside className="flex h-full w-80 shrink-0 flex-col justify-center border-l border-line bg-sidebar p-5 text-center">
        <p className="text-xs font-medium text-ink">Inspector</p>
        <p className="mt-1.5 text-xs text-muted">
          Select a file in the explorer, click a node in the dependency graph, or pick a function to inspect its details and source code.
        </p>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-80 xl:w-96 shrink-0 flex-col border-l border-line bg-sidebar">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Inspector
        </span>
        {selectedFunction && (
          <button
            type="button"
            onClick={() => setSelectedFunctionId(null)}
            className="text-[11px] text-accent hover:underline"
          >
            File view
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-4">
        {selectedFunction && (
          <div className="rounded border border-line bg-panel p-3 space-y-2">
            <div className="flex items-center gap-1.5">
              <FunctionSquare className="h-4 w-4 text-ok shrink-0" />
              <span className="font-mono text-xs font-semibold text-ink">
                {selectedFunction.name}({selectedFunction.parameters.join(', ')})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-muted">
              <div>File:</div>
              <div className="truncate font-mono text-ink">{selectedFunction.filePath}</div>
              <div>Line:</div>
              <div className="font-mono text-ink">
                {selectedFunction.startLine}–{selectedFunction.endLine}
              </div>
              <div>Return Type:</div>
              <div className="truncate font-mono text-ink">
                {selectedFunction.returnType ?? 'inferred / none'}
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
                <ArrowUpRight className="h-3 w-3 text-ok" />
                <span>Outgoing Calls ({selectedFunction.calls.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {selectedFunction.calls.length === 0 ? (
                  <p className="text-[11px] text-muted">None detected</p>
                ) : (
                  selectedFunction.calls.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded bg-canvas px-2 py-1 font-mono text-[11px]"
                    >
                      <span className="text-ink">{c.calleeName}()</span>
                      <span
                        className={
                          c.resolutionStatus === 'unresolved'
                            ? 'text-muted'
                            : 'text-ok'
                        }
                      >
                        {c.resolutionStatus === 'unresolved' ? 'unresolved' : `L${c.line}`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
                <ArrowDownLeft className="h-3 w-3 text-accent" />
                <span>Incoming Calls ({incomingCalls.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {incomingCalls.length === 0 ? (
                  <p className="text-[11px] text-muted">No internal callers resolved</p>
                ) : (
                  incomingCalls.map((inc, idx) => (
                    <button
                      key={`${inc.callerName}-${inc.line}-${idx}`}
                      type="button"
                      onClick={() => selectFile(inc.fileId, inc.line)}
                      className="flex w-full items-center justify-between rounded bg-canvas px-2 py-1 text-left font-mono text-[11px] text-ink hover:bg-elevated"
                    >
                      <span>{inc.callerName}()</span>
                      <span className="text-muted">L{inc.line}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {selectedFile && (
          <>
            <div className="rounded border border-line bg-panel p-3 space-y-2">
              <div className="flex items-center gap-1.5">
                <FileCode2 className="h-4 w-4 text-accent shrink-0" />
                <span className="truncate font-mono text-xs font-semibold text-ink">
                  {selectedFile.name}
                </span>
              </div>
              <p className="break-all font-mono text-[11px] text-muted">
                {selectedFile.path}
              </p>

              <div className="grid grid-cols-2 gap-y-1 text-[11px] pt-1">
                <span className="text-muted">Role / Type</span>
                <span className="font-mono text-ink">{selectedFile.roleType}</span>
                <span className="text-muted">Lines</span>
                <span className="font-mono text-ink">{selectedFile.lineCount}</span>
                <span className="text-muted">Imports / Exports</span>
                <span className="font-mono text-ink">
                  {selectedFile.imports.length} / {selectedFile.exports.length}
                </span>
                <span className="text-muted">Functions</span>
                <span className="font-mono text-ink">{selectedFile.functions.length}</span>
                <span className="text-muted">Dependencies</span>
                <span className="font-mono text-ink">
                  in:{depCounts.incoming} out:{depCounts.outgoing}
                </span>
              </div>

              {selectedFile.functions.length > 0 && (
                <div className="pt-2 border-t border-line/70">
                  <p className="text-[11px] font-medium text-muted mb-1">Functions in file</p>
                  <div className="space-y-1">
                    {selectedFile.functions.map((fn) => (
                      <button
                        key={fn.id}
                        type="button"
                        onClick={() => {
                          setSelectedFunctionId(fn.id);
                          selectFile(selectedFile.id, fn.startLine);
                        }}
                        className="flex w-full items-center justify-between rounded bg-canvas px-2 py-1 text-left font-mono text-[11px] text-ink hover:bg-elevated"
                      >
                        <span className="truncate">{fn.name}()</span>
                        <span className="text-muted">:{fn.startLine}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted">
                <span>Read-only Source</span>
                <span className="font-mono">{selectedFile.extension || 'text'}</span>
              </div>
              {selectedFile.content ? (
                <CodeInspectorEditor
                  value={selectedFile.content}
                  extension={selectedFile.extension}
                  targetLine={targetLine}
                  height="280px"
                />
              ) : (
                <div className="rounded border border-line bg-panel p-3 text-xs text-muted">
                  Source text was not persisted for this stored session. Re-import the folder or ZIP to view full source text.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}