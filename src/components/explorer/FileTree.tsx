import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
} from 'lucide-react';
import type { ProjectFile } from '../../types/file';
import { normalizePath } from '../../utils/pathUtils';

interface TreeNode {
  name: string;
  path: string;
  kind: 'folder' | 'file';
  file?: ProjectFile;
  children: TreeNode[];
}

function buildTree(files: ProjectFile[]): TreeNode[] {
  interface DraftFolder {
    name: string;
    path: string;
    folders: Map<string, DraftFolder>;
    files: ProjectFile[];
  }

  const root: DraftFolder = {
    name: '',
    path: '',
    folders: new Map(),
    files: [],
  };

  for (const file of files) {
    const parts = normalizePath(file.path).split('/').filter(Boolean);
    let cursor = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const folderName = parts[i]!;
      const folderPath = cursor.path ? `${cursor.path}/${folderName}` : folderName;
      if (!cursor.folders.has(folderName)) {
        cursor.folders.set(folderName, {
          name: folderName,
          path: folderPath,
          folders: new Map(),
          files: [],
        });
      }
      cursor = cursor.folders.get(folderName)!;
    }
    cursor.files.push(file);
  }

  function convert(draft: DraftFolder): TreeNode[] {
    const folderNodes: TreeNode[] = Array.from(draft.folders.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((f) => ({
        name: f.name,
        path: f.path,
        kind: 'folder',
        children: convert(f),
      }));

    const fileNodes: TreeNode[] = draft.files
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((file) => ({
        name: file.name,
        path: file.path,
        kind: 'file',
        file,
        children: [],
      }));

    return [...folderNodes, ...fileNodes];
  }

  return convert(root);
}

function FileIcon({ extension }: { extension: string }) {
  if (extension === '.ts' || extension === '.tsx') {
    return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-accent" />;
  }
  if (extension === '.js' || extension === '.jsx' || extension === '.mjs' || extension === '.cjs') {
    return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-warn" />;
  }
  if (extension === '.json') {
    return <FileJson className="h-3.5 w-3.5 shrink-0 text-ok" />;
  }
  return <FileText className="h-3.5 w-3.5 shrink-0 text-muted" />;
}

interface FileTreeProps {
  files: ProjectFile[];
  selectedFileId: string | null;
  onSelectFile: (fileId: string) => void;
}

export function FileTree({ files, selectedFileId, onSelectFile }: FileTreeProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tree = useMemo(() => buildTree(files), [files]);

  const toggleFolder = (path: string) => {
    setExpanded((prev) => ({
      ...prev,
      [path]: !(prev[path] ?? true),
    }));
  };

  const renderNodes = (nodes: TreeNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.kind === 'folder') {
        const isOpen = expanded[node.path] ?? true;
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              className="flex w-full items-center gap-1.5 py-1 pr-2 text-left text-xs text-ink/90 hover:bg-elevated"
            >
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted" />
              )}
              {isOpen ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-accent/80" />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0 text-accent/80" />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </button>
            {isOpen && renderNodes(node.children, depth + 1)}
          </div>
        );
      }

      const file = node.file!;
      const isSelected = file.id === selectedFileId;
      return (
        <button
          key={file.id}
          type="button"
          onClick={() => onSelectFile(file.id)}
          style={{ paddingLeft: `${depth * 12 + 22}px` }}
          className={`flex w-full items-center justify-between gap-2 py-1 pr-2 text-left text-xs transition-colors ${
            isSelected
              ? 'bg-accent/15 font-medium text-accent'
              : 'text-ink/85 hover:bg-elevated'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <FileIcon extension={file.extension} />
            <span className="truncate">{node.name}</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] text-muted">
            {file.lineCount}L
          </span>
        </button>
      );
    });
  };

  if (files.length === 0) {
    return (
      <div className="px-3 py-4 text-xs text-muted">
        No matching files in project.
      </div>
    );
  }

  return <div className="py-1">{renderNodes(tree)}</div>;
}