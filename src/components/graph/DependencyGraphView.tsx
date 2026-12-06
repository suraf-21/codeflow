import { useEffect, useMemo } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { FitViewIcon } from './GraphToolbarHelpers';
import { FileNodeCard, type FileFlowNode } from './FileNodeCard';
import type { DependencyGraphData } from '../../types/graph';
import { useGraphStore } from '../../store/graphStore';
import { useUiStore } from '../../store/uiStore';
import { saveGraphLayout } from '../../services/storageService';

const nodeTypes = {
  fileCard: FileNodeCard,
};

interface DependencyGraphCanvasProps {
  projectId: string;
  graph: DependencyGraphData;
}

function DependencyGraphCanvas({ projectId, graph }: DependencyGraphCanvasProps) {
  const { fitView } = useReactFlow();
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const roleFilter = useGraphStore((s) => s.roleFilter);
  const hideUnrelated = useGraphStore((s) => s.hideUnrelated);
  const graphSearchQuery = useGraphStore((s) => s.graphSearchQuery);
  const customPositions = useGraphStore((s) => s.customPositions);
  const resetCounter = useGraphStore((s) => s.resetCounter);
  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);
  const setCustomPosition = useGraphStore((s) => s.setCustomPosition);
  const selectFile = useUiStore((s) => s.selectFile);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedNodeId) return set;
    set.add(selectedNodeId);
    for (const e of graph.edges) {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    }
    return set;
  }, [graph.edges, selectedNodeId]);

  const filteredNodes = useMemo(() => {
    const q = graphSearchQuery.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (roleFilter !== 'all' && n.roleType !== roleFilter) return false;
      if (hideUnrelated && selectedNodeId && !connectedNodeIds.has(n.id)) return false;
      if (q && !n.label.toLowerCase().includes(q) && !n.filePath.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [graph.nodes, roleFilter, hideUnrelated, selectedNodeId, connectedNodeIds, graphSearchQuery]);

  const visibleNodeIdSet = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const flowNodes: FileFlowNode[] = useMemo(() => {
    const q = graphSearchQuery.trim().toLowerCase();
    return filteredNodes.map((node) => {
      const isSelected = selectedNodeId === node.id;
      const matchesSearch = q.length > 0 && (node.label.toLowerCase().includes(q) || node.filePath.toLowerCase().includes(q));
      const isDimmed = Boolean(
        (selectedNodeId && !connectedNodeIds.has(node.id)) ||
          (q.length > 0 && !matchesSearch)
      );

      return {
        id: node.id,
        type: 'fileCard',
        position: customPositions[node.id] ?? node.position,
        data: {
          label: node.label,
          filePath: node.filePath,
          extension: node.extension,
          roleType: node.roleType,
          incomingCount: node.incomingCount,
          outgoingCount: node.outgoingCount,
          functionCount: node.functionCount,
          hasCircularEdge: node.hasCircularEdge,
          hasUnresolvedImport: node.hasUnresolvedImport,
          isSelected,
          isDimmed,
        },
      };
    });
  }, [filteredNodes, selectedNodeId, connectedNodeIds, customPositions, graphSearchQuery]);

  const flowEdges: Edge[] = useMemo(() => {
    return graph.edges
      .filter((e) => visibleNodeIdSet.has(e.source))
      .map((edge) => {
        const isHighlighted =
          selectedNodeId !== null &&
          (edge.source === selectedNodeId || edge.target === selectedNodeId);
        const isDimmed = selectedNodeId !== null && !isHighlighted;

        const strokeColor =
          edge.kind === 'circular'
            ? '#FBBF24'
            : edge.kind === 'unresolved'
              ? '#F87171'
              : isHighlighted
                ? '#60A5FA'
                : '#475569';

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          label: edge.label,
          animated: edge.kind === 'circular',
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
          },
          style: {
            stroke: strokeColor,
            strokeWidth: isHighlighted ? 2.2 : 1.4,
            strokeDasharray: edge.kind === 'unresolved' ? '4 4' : undefined,
            opacity: isDimmed ? 0.2 : 1,
          },
          labelStyle: {
            fill: '#8B9AAA',
            fontSize: 10,
            fontFamily: 'JetBrains Mono, monospace',
          },
          labelBgStyle: {
            fill: '#10161F',
            fillOpacity: 0.9,
          },
        };
      });
  }, [graph.edges, visibleNodeIdSet, selectedNodeId]);

  const onNodesChange = (changes: NodeChange<FileFlowNode>[]) => {
    for (const ch of changes) {
      if (ch.type === 'position' && ch.position && ch.dragging === false) {
        setCustomPosition(ch.id, ch.position);
      }
    }
  };

  useEffect(() => {
    if (Object.keys(customPositions).length > 0) {
      void saveGraphLayout(projectId, customPositions);
    }
  }, [customPositions, projectId]);

  useEffect(() => {
    if (resetCounter > 0) {
      window.requestAnimationFrame(() => {
        void fitView({ padding: 0.2, duration: 200 });
      });
    }
  }, [resetCounter, fitView]);

  return (
    <div className="relative h-full w-full bg-canvas">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_evt, node) => {
          setSelectedNodeId(node.id);
          selectFile(node.id, null);
        }}
        onPaneClick={() => setSelectedNodeId(null)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
      >
        <Background color="#1E293B" gap={20} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(n) => (n.id === selectedNodeId ? '#60A5FA' : '#1B2532')}
          maskColor="rgba(11, 15, 20, 0.75)"
        />
      </ReactFlow>
      <FitViewIcon onFit={() => void fitView({ padding: 0.2, duration: 200 })} />
    </div>
  );
}

export function DependencyGraphView({
  projectId,
  graph,
}: {
  projectId: string;
  graph: DependencyGraphData;
}) {
  return (
    <ReactFlowProvider>
      <DependencyGraphCanvas projectId={projectId} graph={graph} />
    </ReactFlowProvider>
  );
}