// Sample backstage layout as a graph. Nodes are exits, entrances, stations and
// walkway junctions; edges are walkable connections with estimated travel
// times in seconds. Coordinates use the map's 340 × 330 SVG viewBox.

export type NodeKind = "exit" | "entrance" | "station" | "junction";

export type BackstageNode = {
  id: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
};

export type Walkway = { from: string; to: string; seconds: number };

export const NODES: BackstageNode[] = [
  { id: "slExit", label: "SL exit", kind: "exit", x: 34, y: 196 },
  { id: "usCenter", label: "US center", kind: "entrance", x: 300, y: 50 },
  { id: "booth1", label: "Booth 1", kind: "station", x: 36, y: 40 },
  { id: "booth2", label: "Booth 2", kind: "station", x: 46, y: 306 },
  { id: "stationA", label: "Station A", kind: "station", x: 128, y: 262 },
  { id: "stationC", label: "Station C", kind: "station", x: 304, y: 300 },
  { id: "loft", label: "Storage loft", kind: "station", x: 196, y: 22 },
  { id: "propTable", label: "Prop table", kind: "station", x: 226, y: 304 },
  { id: "jSL", label: "SL wing", kind: "junction", x: 36, y: 250 },
  { id: "jDS", label: "DS crossover", kind: "junction", x: 176, y: 262 },
  { id: "jSR", label: "SR wing", kind: "junction", x: 304, y: 230 },
  { id: "jUS", label: "US crossover", kind: "junction", x: 120, y: 50 },
];

export const WALKWAYS: Walkway[] = [
  { from: "slExit", to: "jSL", seconds: 2 },
  { from: "jSL", to: "booth2", seconds: 2 },
  { from: "jSL", to: "stationA", seconds: 2 },
  { from: "stationA", to: "jDS", seconds: 2 },
  { from: "jDS", to: "propTable", seconds: 2 },
  { from: "jDS", to: "jSR", seconds: 4 },
  { from: "jSR", to: "stationC", seconds: 3 },
  { from: "jSR", to: "usCenter", seconds: 2 },
  { from: "slExit", to: "jUS", seconds: 6 },
  { from: "jUS", to: "booth1", seconds: 3 },
  { from: "jUS", to: "usCenter", seconds: 9 },
  // The storage loft has no walkway connection in this sample layout.
];

/** Stations a costume piece can be moved to. */
export const STATIONS = NODES.filter(
  (n) => n.kind === "station" && n.id !== "propTable",
);

export const nodeById = (id: string) => NODES.find((n) => n.id === id);

export type Route = { path: string[]; seconds: number };

/** Dijkstra's algorithm over the walkway graph. Returns null if unreachable. */
export function shortestRoute(
  from: string,
  to: string,
  walkways: Walkway[] = WALKWAYS,
): Route | null {
  if (from === to) return { path: [from], seconds: 0 };
  const adj = new Map<string, { to: string; seconds: number }[]>();
  for (const w of walkways) {
    if (!adj.has(w.from)) adj.set(w.from, []);
    if (!adj.has(w.to)) adj.set(w.to, []);
    adj.get(w.from)!.push({ to: w.to, seconds: w.seconds });
    adj.get(w.to)!.push({ to: w.from, seconds: w.seconds });
  }
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist)
      if (!done.has(id) && d < best) {
        best = d;
        u = id;
      }
    if (u === null) return null;
    if (u === to) break;
    done.add(u);
    for (const e of adj.get(u) ?? []) {
      const nd = best + e.seconds;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, u);
      }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0])!);
  return { path, seconds: dist.get(to)! };
}

/** Join routes between consecutive stops into one route. */
export function routeThrough(stops: string[]): Route | null {
  const path: string[] = [stops[0]];
  let seconds = 0;
  for (let i = 1; i < stops.length; i++) {
    const leg = shortestRoute(stops[i - 1], stops[i]);
    if (!leg) return null;
    path.push(...leg.path.slice(1));
    seconds += leg.seconds;
  }
  return { path, seconds };
}

/** Rough walking distance in metres for display (1 viewBox unit ≈ 0.1 m). */
export function routeMeters(route: Route) {
  let d = 0;
  for (let i = 1; i < route.path.length; i++) {
    const a = nodeById(route.path[i - 1])!;
    const b = nodeById(route.path[i])!;
    d += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return Math.round(d / 10);
}
