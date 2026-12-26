import type { ChargingPod, RouteEdge, RouteGraph } from '../types/fleet';

export interface AdjacencyEdge {
  to: string;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
}

export type AdjacencyList = Map<string, AdjacencyEdge[]>;

export interface PathResult {
  found: boolean;
  distanceKm: number;
  durationMin: number;
  nodePath: string[];
  geometry: [number, number][];
}

export function buildAdjacencyList(graph: RouteGraph): AdjacencyList {
  const adj: AdjacencyList = new Map();

  const addDirected = (from: string, edge: AdjacencyEdge) => {
    const list = adj.get(from);
    if (list) {
      list.push(edge);
    } else {
      adj.set(from, [edge]);
    }
  };

  for (const edge of graph.edges as RouteEdge[]) {
    addDirected(edge.from, {
      to: edge.to,
      distanceKm: edge.distanceKm,
      durationMin: edge.durationMin,
      geometry: edge.geometry,
    });
    addDirected(edge.to, {
      to: edge.from,
      distanceKm: edge.distanceKm,
      durationMin: edge.durationMin,
      geometry: [...edge.geometry].reverse(),
    });
  }

  return adj;
}

/**
 * Dijkstra shortest-path routing over road distances (km).
 */
export function findShortestPath(
  adj: AdjacencyList,
  fromId: string,
  toId: string,
): PathResult {
  if (fromId === toId) {
    return {
      found: true,
      distanceKm: 0,
      durationMin: 0,
      nodePath: [fromId],
      geometry: [],
    };
  }

  const dist = new Map<string, number>();
  const dur = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: AdjacencyEdge }>();
  const visited = new Set<string>();

  dist.set(fromId, 0);
  dur.set(fromId, 0);

  // Simple priority queue via linear scan (50 nodes -> very fast and deterministic)
  const queue = new Set<string>([fromId]);

  while (queue.size > 0) {
    let current: string | null = null;
    let bestDist = Infinity;
    for (const id of queue) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestDist) {
        bestDist = d;
        current = id;
      }
    }

    if (current === null || bestDist === Infinity) break;
    queue.delete(current);

    if (current === toId) break;
    if (visited.has(current)) continue;
    visited.add(current);

    const neighbors = adj.get(current) ?? [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const alt = bestDist + edge.distanceKm;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        dur.set(edge.to, (dur.get(current) ?? 0) + edge.durationMin);
        prev.set(edge.to, { nodeId: current, edge });
        queue.add(edge.to);
      }
    }
  }

  const totalDist = dist.get(toId);
  if (totalDist === undefined) {
    return {
      found: false,
      distanceKm: Infinity,
      durationMin: Infinity,
      nodePath: [],
      geometry: [],
    };
  }

  const nodePath: string[] = [];
  const edgeChain: AdjacencyEdge[] = [];
  let cursor: string | undefined = toId;
  while (cursor !== undefined) {
    nodePath.push(cursor);
    const step = prev.get(cursor);
    if (!step) break;
    edgeChain.push(step.edge);
    cursor = step.nodeId;
  }
  nodePath.reverse();
  edgeChain.reverse();

  const geometry: [number, number][] = [];
  for (const edge of edgeChain) {
    for (let i = 0; i < edge.geometry.length; i++) {
      const pt = edge.geometry[i]!;
      if (geometry.length === 0 || i > 0) {
        geometry.push(pt);
      }
    }
  }

  return {
    found: true,
    distanceKm: Number(totalDist.toFixed(3)),
    durationMin: Number((dur.get(toId) ?? 0).toFixed(2)),
    nodePath,
    geometry,
  };
}

export function findNearestPod(
  adj: AdjacencyList,
  fromId: string,
  pods: ChargingPod[],
): { pod: ChargingPod; path: PathResult } | null {
  let best: { pod: ChargingPod; path: PathResult } | null = null;
  for (const pod of pods) {
    const path = findShortestPath(adj, fromId, pod.checkpointId);
    if (!path.found) continue;
    if (!best || path.distanceKm < best.path.distanceKm) {
      best = { pod, path };
    }
  }
  return best;
}
