import { useState } from "react";
import { Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import {
  NODES,
  WALKWAYS,
  nodeById,
  routeMeters,
  routeThrough,
  type Route,
} from "../lib/backstage";
import type { Plan } from "../lib/planStore";
import { ENTRANCE_NODE, EXIT_NODE, fmt, type Schedule } from "../lib/schedule";

type Person = "maya" | "sam" | "alex";
const NAME: Record<Person, string> = { maya: "Maya", sam: "Sam", alex: "Alex" };
// Where each person starts and must end up around this change.
const START: Record<Person, string> = {
  maya: EXIT_NODE,
  sam: "propTable",
  alex: "stationA",
};
const END: Record<Person, string | null> = {
  maya: ENTRANCE_NODE,
  sam: "stationC", // preset Jonah after this change
  alex: null,
};

type Stop = { node: string; label: string };

/** Stops in task order: start, the dress station if they work there, end. */
function stopsFor(person: Person, sched: Schedule, station: string): Stop[] {
  const mine = sched.tasks
    .filter((t) => t.assignees.includes(NAME[person]))
    .sort((a, b) => a.start - b.start);
  const stops: Stop[] = [
    {
      node: START[person],
      label: person === "sam" ? "Joe prop handoff" : "Start",
    },
  ];
  if (mine.length)
    stops.push({ node: station, label: mine.map((t) => t.name).join(" · ") });
  const end = END[person];
  if (end)
    stops.push({
      node: end,
      label: person === "maya" ? "Entrance" : "Preset Jonah",
    });
  // Merge consecutive stops at the same place.
  return stops.filter((s, i) => i === 0 || s.node !== stops[i - 1].node);
}

const pathD = (route: Route) =>
  route.path
    .map((id, i) => {
      const n = nodeById(id)!;
      return `${i ? "L" : "M"}${n.x} ${n.y}`;
    })
    .join(" ");

export function MapScreen({
  plan,
  sched,
  update,
}: {
  plan: Plan;
  sched: Schedule;
  update: (change: (p: Plan) => Partial<Plan>, bump?: boolean) => void;
}) {
  const [person, setPerson] = useState<Person>("maya");
  const station = plan.dressStation;
  const stops = stopsFor(person, sched, station);
  const route = routeThrough(stops.map((s) => s.node));
  const dressNode = nodeById(station)!;
  const label = (id: string) => nodeById(id)?.label ?? id;

  const moveDress = () =>
    update(() => ({
      dressStation: station === "stationA" ? "booth2" : "stationA",
    }));

  return (
    <main className="page">
      <PageIntro
        eyebrow="Backstage · Scene 4"
        title="Route & stations"
        detail="Trace a person’s path and check every handoff."
        action={<span className="version-chip">Plan v{plan.version}</span>}
      />
      <div className="map-layout">
        <div className="map-column">
          <div className="segmented" role="group" aria-label="Select person">
            {(["maya", "sam", "alex"] as Person[]).map((p) => (
              <button
                key={p}
                className={person === p ? "active" : ""}
                aria-pressed={person === p}
                onClick={() => setPerson(p)}
              >
                {NAME[p]}
              </button>
            ))}
          </div>
          <section className="map-board">
            <div className="map-grid" />
            <svg
              className="map-drawing"
              viewBox="0 0 340 330"
              role="img"
              aria-label={`Backstage map. ${NAME[person]}’s route: ${stops.map((s, i) => `${i + 1}. ${label(s.node)}`).join(", ")}. Red dress at ${label(station)}.`}
            >
              <defs>
                {(
                  [
                    ["maya", "#2a7062"],
                    ["sam", "#46718a"],
                    ["alex", "#a27b2f"],
                  ] as const
                ).map(([id, color]) => (
                  <marker
                    key={id}
                    id={`arrow-${id}`}
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto"
                  >
                    <path d="M0 0 10 5 0 10Z" fill={color} />
                  </marker>
                ))}
              </defs>
              <g className="walkways">
                {WALKWAYS.map((w) => {
                  const a = nodeById(w.from)!;
                  const b = nodeById(w.to)!;
                  return (
                    <line
                      key={`${w.from}-${w.to}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                    />
                  );
                })}
              </g>
              <g className="stage-shape">
                <rect x="71" y="82" width="211" height="129" />
                <text x="176.5" y="146" className="stage-title">
                  MAIN STAGE
                </text>
                <text x="176.5" y="162" className="stage-sub">
                  Scene 4
                </text>
              </g>
              {route && (
                <path
                  className={`route-path route-${person}`}
                  d={pathD(route)}
                  markerMid={`url(#arrow-${person})`}
                  markerEnd={`url(#arrow-${person})`}
                />
              )}
              {NODES.filter((n) => n.kind !== "junction").map((n) => {
                const w = n.label.length * 4.6 + 14;
                const isDress = n.id === station;
                return (
                  <g
                    key={n.id}
                    className={`map-node node-${n.kind} ${isDress ? "node-dress" : ""}`}
                    transform={`translate(${n.x} ${n.y})`}
                  >
                    <rect x={-w / 2} y={-9} width={w} height={18} rx={6} />
                    <text y={3}>{n.label}</text>
                  </g>
                );
              })}
              {stops.map((s, i) => {
                const n = nodeById(s.node)!;
                return (
                  <g
                    key={`${s.node}-${i}`}
                    className={`route-stop stop-${person}`}
                    transform={`translate(${n.x + 14} ${n.y - 16})`}
                  >
                    <title>{`${i + 1}. ${label(s.node)} · ${s.label}`}</title>
                    <circle r="8" />
                    <text y="3">{i + 1}</text>
                  </g>
                );
              })}
              <g
                className="dress-marker"
                transform={`translate(${dressNode.x} ${dressNode.y + (dressNode.y > 280 ? -24 : 24)})`}
              >
                <rect x="-28" y="-10" width="56" height="20" rx="6" />
                <text y="3.5">Red dress</text>
              </g>
            </svg>
          </section>
          <div className="route-summary">
            <div>
              <Icon name="route" />
              <span>
                <small>
                  {NAME[person]}’s route
                  {stops.length > 1
                    ? ` · ${stops.map((s) => label(s.node)).join(" → ")}`
                    : ""}
                </small>
                <b>
                  {route
                    ? `${routeMeters(route)} m · ${fmt(route.seconds)} travel`
                    : "No walkable route"}
                </b>
              </span>
            </div>
            <span
              className={`impact ${station !== "booth2" ? "positive" : ""}`}
            >
              {fmt(route?.seconds ?? 0)}
            </span>
          </div>
        </div>
        <div className="map-details">
          <section className="piece-card">
            <div className="costume-icon large">
              <Icon name="shirt" size={24} />
            </div>
            <div>
              <p className="eyebrow">Selected piece</p>
              <h3>Red dress</h3>
              <p>{label(station)} · current station</p>
            </div>
            <span className="pill pill-ready">Look 3</span>
          </section>
          <div className="prep-grid">
            <div>
              <span>01</span>
              <p>
                <b>Unzip fully</b>
                <small>Check hook at waist</small>
              </p>
            </div>
            <div>
              <span>02</span>
              <p>
                <b>Pool skirt</b>
                <small>Hem inside, label front</small>
              </p>
            </div>
          </div>
          <button className="primary-button" onClick={moveDress}>
            <Icon name="pin" size={18} />
            {station === "stationA"
              ? "Return dress to Booth 2"
              : "Move dress closer to Station A"}
          </button>
          <p className="button-caption">
            {station === "booth2"
              ? "This will shorten Maya’s route and update the sequence."
              : `Dress at ${label(station)} · ${sched.travel} sec of travel in the sequence.`}
          </p>
        </div>
      </div>
    </main>
  );
}
