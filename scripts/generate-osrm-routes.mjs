import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const checkpointsPath = path.join(rootDir, 'src', 'data', 'checkpoints.json');
const routesPath = path.join(rootDir, 'src', 'data', 'routes.json');

const checkpoints = JSON.parse(fs.readFileSync(checkpointsPath, 'utf8'));

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const q = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.sqrt(q));
}

function buildConnectedEdgePairs(nodes, k = 4) {
  const pairSet = new Set();
  const adj = new Map(nodes.map((n) => [n.id, new Set()]));

  const addEdge = (idA, idB) => {
    if (idA === idB) return;
    const key = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
    pairSet.add(key);
    adj.get(idA).add(idB);
    adj.get(idB).add(idA);
  };

  for (const node of nodes) {
    const nearest = nodes
      .filter((other) => other.id !== node.id)
      .map((other) => ({ id: other.id, dist: haversineKm(node, other) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, k);

    for (const n of nearest) {
      addEdge(node.id, n.id);
    }
  }

  // Ensure single connected component
  const getComponents = () => {
    const visited = new Set();
    const comps = [];
    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      const comp = [];
      const queue = [node.id];
      visited.add(node.id);
      while (queue.length > 0) {
        const cur = queue.shift();
        comp.push(cur);
        for (const nxt of adj.get(cur)) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
      comps.push(comp);
    }
    return comps;
  };

  const byId = new Map(nodes.map((n) => [n.id, n]));
  let comps = getComponents();
  while (comps.length > 1) {
    const main = comps[0];
    let bestPair = null;
    let bestDist = Infinity;
    for (let i = 1; i < comps.length; i++) {
      for (const aId of main) {
        for (const bId of comps[i]) {
          const d = haversineKm(byId.get(aId), byId.get(bId));
          if (d < bestDist) {
            bestDist = d;
            bestPair = [aId, bId];
          }
        }
      }
    }
    if (!bestPair) break;
    addEdge(bestPair[0], bestPair[1]);
    comps = getComponents();
  }

  return Array.from(pairSet).map((key) => key.split('|'));
}

async function fetchOsrmEdge(fromNode, toNode, attempt = 1) {
  const url = `https://router.project-osrm.org/route/v1/driving/${fromNode.lng},${fromNode.lat};${toNode.lng},${toNode.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) {
    if ((res.status === 429 || res.status >= 500) && attempt <= 3) {
      await new Promise((r) => setTimeout(r, 600 * attempt));
      return fetchOsrmEdge(fromNode, toNode, attempt + 1);
    }
    throw new Error(`OSRM HTTP ${res.status} for ${fromNode.id} -> ${toNode.id}`);
  }
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
    throw new Error(`OSRM returned ${data.code} for ${fromNode.id} -> ${toNode.id}`);
  }
  const route = data.routes[0];
  const geometry = route.geometry.coordinates.map(([lng, lat]) => [
    Number(lat.toFixed(6)),
    Number(lng.toFixed(6)),
  ]);
  return {
    from: fromNode.id,
    to: toNode.id,
    distanceKm: Number((route.distance / 1000).toFixed(3)),
    durationMin: Number((route.duration / 60).toFixed(2)),
    geometry,
  };
}

async function main() {
  const pairs = buildConnectedEdgePairs(checkpoints, 4);
  const byId = new Map(checkpoints.map((c) => [c.id, c]));
  console.log(`Generating ${pairs.length} OSRM road edges for ${checkpoints.length} checkpoints...`);

  const edges = [];
  for (let i = 0; i < pairs.length; i++) {
    const [fromId, toId] = pairs[i];
    const edge = await fetchOsrmEdge(byId.get(fromId), byId.get(toId));
    edges.push(edge);
    if ((i + 1) % 20 === 0 || i + 1 === pairs.length) {
      console.log(`Fetched ${i + 1}/${pairs.length} edges`);
    }
    await new Promise((r) => setTimeout(r, 60));
  }

  const output = {
    generatedAt: new Date().toISOString(),
    source: 'OSRM (router.project-osrm.org)',
    edges,
  };

  fs.writeFileSync(routesPath, JSON.stringify(output, null, 2));
  console.log(`Saved ${edges.length} OSRM edges to ${routesPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
