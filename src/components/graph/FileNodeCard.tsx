import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { AlertCircle, FileCode2, RefreshCw } from 'lucide-react';
import type { FileRoleType } from '../../types/file';

export interface FileNodeCardData extends Record<string, unknown> {
  label: string;
  filePath: string;
  extension: string;
  roleType: FileRoleType;
  incomingCount: number;
  outgoingCount: number;
  functionCount: number;
  hasCircularEdge: boolean;
  hasUnresolvedImport: boolean;
  isSelected: boolean;
  isDimmed: boolean;
}

export type FileFlowNode = Node<FileNodeCardData, 'fileCard'>;

export function FileNodeCard({ data }: NodeProps<FileFlowNode>) {
  return (
    <div
      className={`min-w-[195px] rounded-md border px-3 py-2 text-xs transition-opacity ${
        data.isSelected
          ? 'border-accent bg-elevated ring-1 ring-accent'
          : data.hasCircularEdge
            ? 'border-warn/80 bg-panel'
            : 'border-line bg-panel hover:border-accent/60'
      } ${data.isDimmed ? 'opacity-30' : 'opacity-100'}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-line !bg-accent"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span className="truncate font-mono text-xs font-semibold text-ink">
            {data.label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {data.hasCircularEdge && (
            <span title="Part of circular import">
              <RefreshCw className="h-3 w-3 text-warn" />
            </span>
          )}
          {data.hasUnresolvedImport && (
            <span title="Has unresolved import">
              <AlertCircle className="h-3 w-3 text-err" />
            </span>
          )}
        </div>
      </div>

      <div className="mt-1 truncate font-mono text-[10px] text-muted">
        {data.filePath}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-1.5 font-mono text-[10px] text-muted">
        <span>in:{data.incomingCount} out:{data.outgoingCount}</span>
        <span>{data.functionCount} fn</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-line !bg-ok"
      />
    </div>
  );
}