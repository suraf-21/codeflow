import { useMemo } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { CallGraphData } from '../../types/graph';
import { useGraphStore } from '../../store/graphStore';
import { useUiStore } from '../../store/uiStore';

interface FunctionNodeData extends Record<string, unknown> {
  label: string;
  filePath: string;
  line: number;
  exported: boolean;
  incomingCallCount: number;
  outgoingCallCount: number;
  isSelected: boolean;
}

function FunctionFlowCard({ data }: { data: FunctionNodeData }) {
  return (
    <div
      className={`min-w-[185px] rounded-md border px-3 py-2 text-xs ${
        data.isSelected
          ? 'border-ok bg-elevated ring-1 ring-ok'
          : 'border-line bg-panel hover:border-ok/60'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-xs font-semibold text-ink">
          {data.label}
        </span>
        {data.exported && (
          <span className="rounded bg-ok/15 px-1.5 py-0.5 font-mono text-[10px] text-ok">
            exp
          </span>
        )}
      </div>
      <div className="mt-1 truncate font-mono text-[10px] text-muted">
        {data.filePath}:{data.line}
      </div>
      <div className="mt-1.5 font-mono text-[10px] text-muted">
        callers:{data.incomingCallCount} calls:{data.outgoingCallCount}
      </div>
    </div>
  );
}

const fnNodeTypes = {
  fnCard: FunctionFlowCard,
};

export function FunctionCallGraphView({
  callGraph,
  searchQuery = '',
}: {
  callGraph: CallGraphData;
  searchQuery?: string;
}) {
  const selectedFunctionId = useGraphStore((s) => s.selectedFunctionId);
  const setSelectedFunctionId = useGraphStore((s) => s.setSelectedFunctionId);
  const selectFile = useUiStore((s) => s.selectFile);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = q
      ? callGraph.nodes.filter(
          (n) =>
            n.label.toLowerCase().includes(q) || n.filePath.toLowerCase().includes(q)
        )
      : callGraph.nodes;
    return base.slice(0, 120);
  }, [callGraph.nodes, searchQuery]);

  const visibleIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const nodes: Node<FunctionNodeData>[] = useMemo(() => {
    return filteredNodes.map((n) => ({
      id: n.id,
      type: 'fnCard',
      position: n.position,
      data: {
        label: n.label,
        filePath: n.filePath,
        line: n.line,
        exported: n.exported,
        incomingCallCount: n.incomingCallCount,
        outgoingCallCount: n.outgoingCallCount,
        isSelected: selectedFunctionId === n.id,
      },
    }));
  }, [filteredNodes, selectedFunctionId]);

  const edges: Edge[] = useMemo(() => {
    return callGraph.edges
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#34D399',
        },
        style: {
          stroke: '#34D399',
          strokeWidth: 1.4,
        },
        labelStyle: {
          fill: '#8B9AAA',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
        },
      }));
  }, [callGraph.edges, visibleIds]);

  return (
    <div className="h-full w-full bg-canvas">
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={fnNodeTypes}
          onNodeClick={(_evt, node) => {
            setSelectedFunctionId(node.id);
            const match = callGraph.nodes.find((n) => n.id === node.id);
            if (match) {
              selectFile(match.fileId, match.line);
            }
          }}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background color="#1E293B" gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}