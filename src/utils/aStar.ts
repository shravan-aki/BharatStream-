export type LatLng = { lat: number; lng: number };

export type FloodZone = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  radiusMeters: number;
};

export const DEFAULT_MONSOON_ZONES: FloodZone[] = [
  { id: "mumbai", label: "Mumbai", lat: 19.076, lng: 72.8777, radiusMeters: 170_000 },
  { id: "kerala", label: "Kerala", lat: 10.3529, lng: 76.512, radiusMeters: 230_000 },
  { id: "assam", label: "Assam", lat: 26.2, lng: 92.0, radiusMeters: 260_000 },
];

function toRad(v: number) {
  return (v * Math.PI) / 180;
}

export function haversineMeters(a: LatLng, b: LatLng) {
  const R = 6371_000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function pathDistanceKm(path: LatLng[]) {
  let meters = 0;
  for (let i = 1; i < path.length; i++) {
    meters += haversineMeters(path[i - 1]!, path[i]!);
  }
  return meters / 1000;
}

function isInZones(p: LatLng, zones: FloodZone[]) {
  return zones.some((z) => haversineMeters(p, z) <= z.radiusMeters);
}

type Node = {
  id: number;
  p: LatLng;
  walkable: boolean;
  neighbors: number[];
};

type RouteOptions = {
  gridSize?: number;
  paddingRatio?: number;
  monsoonZones?: FloodZone[];
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function buildGrid(
  origin: LatLng,
  destination: LatLng,
  isMonsoonMode: boolean,
  opts?: RouteOptions,
) {
  const gridSize = clamp(Math.floor(opts?.gridSize ?? 36), 12, 70);
  const paddingRatio = clamp(opts?.paddingRatio ?? 0.2, 0, 0.6);
  const monsoonZones = opts?.monsoonZones ?? DEFAULT_MONSOON_ZONES;

  const minLat = Math.min(origin.lat, destination.lat);
  const maxLat = Math.max(origin.lat, destination.lat);
  const minLng = Math.min(origin.lng, destination.lng);
  const maxLng = Math.max(origin.lng, destination.lng);

  const padLat = (maxLat - minLat) * paddingRatio + 0.4;
  const padLng = (maxLng - minLng) * paddingRatio + 0.4;

  const south = minLat - padLat;
  const north = maxLat + padLat;
  const west = minLng - padLng;
  const east = maxLng + padLng;

  const nodes: Node[] = [];
  const index = (x: number, y: number) => y * gridSize + x;
  const coord = (x: number, y: number): LatLng => ({
    lat: south + ((north - south) * y) / (gridSize - 1),
    lng: west + ((east - west) * x) / (gridSize - 1),
  });

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const p = coord(x, y);
      const walkable = !isMonsoonMode || !isInZones(p, monsoonZones);
      nodes.push({ id: index(x, y), p, walkable, neighbors: [] });
    }
  }

  const dirs = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ] as const;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const id = index(x, y);
      const n = nodes[id]!;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue;
        n.neighbors.push(index(nx, ny));
      }
    }
  }

  const nearestNodeId = (p: LatLng) => {
    const x = Math.round(((p.lng - west) / (east - west)) * (gridSize - 1));
    const y = Math.round(((p.lat - south) / (north - south)) * (gridSize - 1));
    return index(clamp(x, 0, gridSize - 1), clamp(y, 0, gridSize - 1));
  };

  const startId = nearestNodeId(origin);
  const goalId = nearestNodeId(destination);

  if (!nodes[startId]!.walkable) nodes[startId]!.walkable = true;
  if (!nodes[goalId]!.walkable) nodes[goalId]!.walkable = true;

  return { nodes, startId, goalId };
}

function reconstructPath(cameFrom: Int32Array, current: number, nodes: Node[]) {
  const out: LatLng[] = [nodes[current]!.p];
  while (cameFrom[current] !== -1) {
    current = cameFrom[current]!;
    out.push(nodes[current]!.p);
  }
  out.reverse();
  return out;
}

export function aStarRoute(
  origin: LatLng,
  destination: LatLng,
  isMonsoonMode: boolean,
  opts?: RouteOptions,
) {
  const { nodes, startId, goalId } = buildGrid(origin, destination, isMonsoonMode, opts);

  const n = nodes.length;
  const cameFrom = new Int32Array(n);
  cameFrom.fill(-1);

  const gScore = new Float64Array(n);
  const fScore = new Float64Array(n);
  gScore.fill(Number.POSITIVE_INFINITY);
  fScore.fill(Number.POSITIVE_INFINITY);

  gScore[startId] = 0;
  fScore[startId] = haversineMeters(nodes[startId]!.p, nodes[goalId]!.p);

  const openSet = new Set<number>();
  openSet.add(startId);

  const inOpen = new Uint8Array(n);
  inOpen[startId] = 1;

  const pickLowestF = () => {
    let best = -1;
    let bestF = Number.POSITIVE_INFINITY;
    for (const id of openSet) {
      const f = fScore[id]!;
      if (f < bestF) {
        bestF = f;
        best = id;
      }
    }
    return best;
  };

  let steps = 0;
  const maxSteps = Math.min(250_000, n * 120);

  while (openSet.size > 0 && steps < maxSteps) {
    steps++;
    const current = pickLowestF();
    if (current === -1) break;
    if (current === goalId) {
      const path = reconstructPath(cameFrom, current, nodes);
      return { path, distanceKm: pathDistanceKm(path), explored: steps };
    }

    openSet.delete(current);
    inOpen[current] = 0;

    for (const neighbor of nodes[current]!.neighbors) {
      const nn = nodes[neighbor]!;
      if (!nn.walkable) continue;

      const tentativeG = gScore[current]! + haversineMeters(nodes[current]!.p, nn.p);

      if (tentativeG < gScore[neighbor]!) {
        cameFrom[neighbor] = current;
        gScore[neighbor] = tentativeG;
        fScore[neighbor] = tentativeG + haversineMeters(nn.p, nodes[goalId]!.p);

        if (!inOpen[neighbor]) {
          openSet.add(neighbor);
          inOpen[neighbor] = 1;
        }
      }
    }
  }

  const fallback = [origin, destination];
  return {
    path: fallback,
    distanceKm: pathDistanceKm(fallback),
    explored: steps,
    fallback: true as const,
  };
}
