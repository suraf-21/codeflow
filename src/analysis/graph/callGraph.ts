import type { FunctionInfo } from '../../types/file';
import type { CallGraphData, CallGraphEdge, CallGraphNode, GraphNodePosition } from '../../types/graph';

export function buildCallGraph(functions: FunctionInfo[]): CallGraphData {
  const fnMap = new Map<string, FunctionInfo>();
  const incomingCounts = new Map<string, number>();
  const outgoingCounts = new Map<string, number>();

  for (const fn of functions) {
    fnMap.set(fn.id, fn);
    incomingCounts.set(fn.id, 0);
    outgoingCounts.set(fn.id, 0);
  }

  const edges: CallGraphEdge[] = [];
  const seenEdgeKeys = new Set<string>();

  for (const fn of functions) {
    for (const call of fn.calls) {
      if (call.calleeId && fnMap.has(call.calleeId)) {
        const edgeKey = `${fn.id}->${call.calleeId}`;
        outgoingCounts.set(fn.id, (outgoingCounts.get(fn.id) ?? 0) + 1);
        incomingCounts.set(call.calleeId, (incomingCounts.get(call.calleeId) ?? 0) + 1);

        if (!seenEdgeKeys.has(edgeKey)) {
          seenEdgeKeys.add(edgeKey);
          edges.push({
            id: `call-edge:${fn.id}:${call.calleeId}:${call.line}`,
            source: fn.id,
            target: call.calleeId,
            label: `${call.calleeName}()`,
            line: call.line,
            resolutionStatus: call.resolutionStatus,
            isUnresolvedTarget: false,
          });
        }
      }
    }
  }

  const cols = 3;
  const xGap = 310;
  const yGap = 110;
  const positions = new Map<string, GraphNodePosition>();

  functions.forEach((fn, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    positions.set(fn.id, {
      x: 60 + col * xGap,
      y: 60 + row * yGap,
    });
  });

  const nodes: CallGraphNode[] = functions.map((fn) => ({
    id: fn.id,
    functionId: fn.id,
    label: fn.className ? `${fn.className}.${fn.name}()` : `${fn.name}()`,
    fileId: fn.fileId,
    filePath: fn.filePath,
    line: fn.startLine,
    exported: fn.exported,
    parameters: fn.parameters,
    returnType: fn.returnType,
    incomingCallCount: incomingCounts.get(fn.id) ?? 0,
    outgoingCallCount: outgoingCounts.get(fn.id) ?? 0,
    position: positions.get(fn.id) ?? { x: 60, y: 60 },
  }));

  return { nodes, edges };
}