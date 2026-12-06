import { useMemo, useState } from 'react';
import { FolderTree, Search } from 'lucide-react';
import type { ProjectFile } from '../../types/file';
import { countFoldersInFiles } from '../../utils/pathUtils';
import { FileTree } from '../../components/explorer/FileTree';
import { useUiStore } from '../../store/uiStore';

interface ExplorerViewProps {
  files: ProjectFile[];
}

export function ExplorerView({ files }: ExplorerViewProps) {
  const [query, setQuery] = useState('');
  const selectedFileId = useUiStore((s) => s.selectedFileId);
  const selectFile = useUiStore((s) => s.selectFile);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q)
    );
  }, [files, query]);

  const folderCount = useMemo(
    () => countFoldersInFiles(files.map((f) => f.path)),
    [files]
  );

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) ?? null,
    [files, selectedFileId]
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sidebar px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted">
          <FolderTree className="h-4 w-4 text-accent" />
          <span className="font-medium text-ink">Project Structure</span>
          <span>•</span>
          <span>{files.length} files</span>
          <span>•</span>
          <span>{folderCount} folders</span>
        </div>

        <div className="flex items-center rounded border border-line bg-canvas px-2.5 py-1">
          <Search className="mr-1.5 h-3.5 w-3.5 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter file tree..."
            className="w-48 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
          />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        <div className="overflow-y-auto border-r border-line p-2">
          <FileTree
            files={filtered}
            selectedFileId={selectedFileId}
            onSelectFile={(id) => selectFile(id, null)}
          />
        </div>

        <div className="overflow-y-auto p-4">
          {!selectedFile ? (
            <p className="text-xs text-muted">
              Select a file from the directory tree to inspect its parsed imports, exports, classes, and functions.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="rounded border border-line bg-panel p-3.5 space-y-1.5">
                <div className="font-mono text-sm font-semibold text-ink">
                  {selectedFile.name}
                </div>
                <div className="font-mono text-[11px] text-muted">
                  {selectedFile.path}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 font-mono text-[11px]">
                  <div className="rounded bg-canvas p-2">
                    <div className="text-muted">Extension</div>
                    <div className="mt-0.5 text-ink">{selectedFile.extension || 'n/a'}</div>
                  </div>
                  <div className="rounded bg-canvas p-2">
                    <div className="text-muted">Lines</div>
                    <div className="mt-0.5 text-ink">{selectedFile.lineCount}</div>
                  </div>
                  <div className="rounded bg-canvas p-2">
                    <div className="text-muted">Type</div>
                    <div className="mt-0.5 text-ink">{selectedFile.roleType}</div>
                  </div>
                </div>
              </div>

              <div className="rounded border border-line bg-panel p-3.5">
                <h4 className="font-semibold text-ink">
                  Imports ({selectedFile.imports.length})
                </h4>
                {selectedFile.imports.length === 0 ? (
                  <p className="mt-1.5 text-muted">No imports in this file.</p>
                ) : (
                  <ul className="mt-2 space-y-1 font-mono text-[11px]">
                    {selectedFile.imports.map((imp) => (
                      <li
                        key={imp.id}
                        className="flex items-center justify-between rounded bg-canvas px-2.5 py-1.5"
                      >
                        <span className="truncate text-ink">{imp.specifier}</span>
                        <span
                          className={
                            imp.resolutionStatus === 'resolved'
                              ? 'text-ok'
                              : imp.resolutionStatus === 'unresolved'
                                ? 'text-err'
                                : 'text-muted'
                          }
                        >
                          {imp.resolutionStatus}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded border border-line bg-panel p-3.5">
                <h4 className="font-semibold text-ink">
                  Exports ({selectedFile.exports.length}) & Classes ({selectedFile.classes.length})
                </h4>
                {selectedFile.exports.length === 0 && selectedFile.classes.length === 0 ? (
                  <p className="mt-1.5 text-muted">No exports or classes detected.</p>
                ) : (
                  <ul className="mt-2 space-y-1 font-mono text-[11px]">
                    {selectedFile.exports.map((exp, idx) => (
                      <li
                        key={`${exp.name}-${exp.line}-${idx}`}
                        className="flex items-center justify-between rounded bg-canvas px-2.5 py-1"
                      >
                        <span className="text-ink">export {exp.name}</span>
                        <span className="text-muted">
                          {exp.kind} • L{exp.line}
                        </span>
                      </li>
                    ))}
                    {selectedFile.classes.map((cls) => (
                      <li
                        key={cls.id}
                        className="flex items-center justify-between rounded bg-canvas px-2.5 py-1"
                      >
                        <span className="text-accent">class {cls.name}</span>
                        <span className="text-muted">
                          {cls.methods.length} methods • L{cls.startLine}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}