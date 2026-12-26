import { config } from "../config/config.js";
import type { Location, Pod, RouteLeg } from "../models/types.js";
import { energyPerKm } from "./range.service.js";

const EARTH_RADIUS_KM = 6371;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Returns the great-circle distance in kilometres between two locations.
 */
export function haversineKm(a: Location, b: Location): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Returns a complete weighted graph keyed by location id, where each edge
 * weight is the haversine distance in km. No self-edges are included.
 */
export function buildGraph(
  locations: Location[],
): Map<string, Map<string, number>> {
  const graph = new Map<string, Map<string, number>>();

  for (const a of locations) {
    const edges = new Map<string, number>();
    for (const b of locations) {
      if (a.id === b.id) continue;
      edges.set(b.id, haversineKm(a, b));
    }
    graph.set(a.id, edges);
  }

  return graph;
}

/**
 * Returns the shortest path (Dijkstra) between two ids as an ordered list of ids
 * with the total distance in km, or null if no path exists or an id is unknown.
 */
export function shortestPath(
  graph: Map<string, Map<string, number>>,
  fromId: string,
  toId: string,
): { path: string[]; distanceKm: number } | null {
  if (!graph.has(fromId) || !graph.has(toId)) {
    return null;
  }

  const distances = new Map<string, number>();
  const previous = new Map<string, string>();
  const visited = new Set<string>();

  for (const id of graph.keys()) {
    distances.set(id, Infinity);
  }
  distances.set(fromId, 0);

  // Simple array-based priority queue: [id, distance] pairs.
  const queue: Array<[string, number]> = [[fromId, 0]];

  while (queue.length > 0) {
    let minIndex = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i][1] < queue[minIndex][1]) {
        minIndex = i;
      }
    }
    const [current, currentDist] = queue.splice(minIndex, 1)[0];

    if (visited.has(current)) continue;
    visited.add(current);

    if (current === toId) break;

    const edges = graph.get(current);
    if (!edges) continue;

    for (const [neighbour, weight] of edges) {
      if (visited.has(neighbour)) continue;
      const candidate = currentDist + weight;
      if (candidate < (distances.get(neighbour) ?? Infinity)) {
        distances.set(neighbour, candidate);
        previous.set(neighbour, current);
        queue.push([neighbour, candidate]);
      }
    }
  }

  const total = distances.get(toId) ?? Infinity;
  if (!Number.isFinite(total)) {
    return null;
  }

  const path: string[] = [];
  let node: string | undefined = toId;
  while (node !== undefined) {
    path.unshift(node);
    node = node === fromId ? undefined : previous.get(node);
  }

  return { path, distanceKm: total };
}

/**
 * Returns one route leg per consecutive pair of ids in the path, with distance
 * in km (2 dp) and energy in kWh (3 dp) for the given vehicle conditions.
 */
export function buildLegs(
  path: string[],
  locationsById: Map<string, Location>,
  input: { weightKg: number; temperatureC: number; speedKmh: number },
): RouteLeg[] {
  const legs: RouteLeg[] = [];
  const perKm = energyPerKm(input);

  for (let i = 0; i < path.length - 1; i++) {
    const from = locationsById.get(path[i]);
    const to = locationsById.get(path[i + 1]);
    if (!from || !to) {
      throw new Error(`buildLegs: unknown location in leg ${path[i]} -> ${path[i + 1]}`);
    }

    const distanceKm = roundTo(haversineKm(from, to), 2);
    legs.push({
      fromId: from.id,
      toId: to.id,
      distanceKm,
      energyKwh: roundTo(distanceKm * perKm, 3),
    });
  }

  return legs;
}

/**
 * Walks the path leg by leg, tracking charge. When a leg would drop the charge
 * below the reserve, inserts the nearest pod and recharges to 100%. Returns the
 * final path, charging stops, whether the route is reachable, and arrival charge.
 */
export function planWithCharging(input: {
  path: string[];
  locationsById: Map<string, Location>;
  pods: Pod[];
  startChargePercent: number;
  capacityKwh: number;
  soh: number;
  weightKg: number;
  temperatureC: number;
  speedKmh: number;
}): {
  path: string[];
  chargingStops: string[];
  reachable: boolean;
  arrivalChargePercent: number;
} {
  const {
    path,
    locationsById,
    pods,
    startChargePercent,
    capacityKwh,
    soh,
    weightKg,
    temperatureC,
    speedKmh,
  } = input;

  const usableKwh = capacityKwh * soh;
  const reserve = config.battery.reserveLevelPercent;
  const chargingStops: string[] = [];

  // Percentage of usable battery used by the leg between two location ids.
  const percentForLeg = (fromId: string, toId: string): number => {
    if (usableKwh <= 0) return Infinity;
    const [leg] = buildLegs([fromId, toId], locationsById, {
      weightKg,
      temperatureC,
      speedKmh,
    });
    if (!leg) return Infinity;
    return (leg.energyKwh / usableKwh) * 100;
  };

  if (path.length === 0) {
    return {
      path: [],
      chargingStops,
      reachable: false,
      arrivalChargePercent: roundTo(startChargePercent, 1),
    };
  }

  const outPath: string[] = [path[0]];
  let charge = startChargePercent;

  for (let i = 0; i < path.length - 1; i++) {
    const current = outPath[outPath.length - 1];
    const next = path[i + 1];
    const used = percentForLeg(current, next);

    if (charge - used >= reserve) {
      outPath.push(next);
      charge -= used;
      continue;
    }

    // Leg would fall below reserve: find the nearest pod to the current location.
    // TODO: check queue and availability in the simulation step
    // Pods are treated as free in this prototype.
    const currentLocation = locationsById.get(current);
    let nearestPod: Pod | undefined;
    let nearestDistance = Infinity;
    if (currentLocation) {
      for (const pod of pods) {
        const podLocation = locationsById.get(pod.locationId);
        if (!podLocation) continue;
        const d = haversineKm(currentLocation, podLocation);
        if (d < nearestDistance) {
          nearestDistance = d;
          nearestPod = pod;
        }
      }
    }

    // No usable pod, or the pod is where we already are (charging would not help).
    if (!nearestPod || nearestPod.locationId === current) {
      return {
        path: outPath,
        chargingStops,
        reachable: false,
        arrivalChargePercent: roundTo(charge, 1),
      };
    }

    outPath.push(nearestPod.locationId);
    chargingStops.push(nearestPod.locationId);
    charge = 100;

    // Check the leg from the pod onward; stop if it still cannot meet the reserve.
    const usedFromPod = percentForLeg(nearestPod.locationId, next);
    if (charge - usedFromPod < reserve) {
      return {
        path: outPath,
        chargingStops,
        reachable: false,
        arrivalChargePercent: roundTo(charge, 1),
      };
    }

    outPath.push(next);
    charge -= usedFromPod;
  }

  return {
    path: outPath,
    chargingStops,
    reachable: true,
    arrivalChargePercent: roundTo(charge, 1),
  };
}


