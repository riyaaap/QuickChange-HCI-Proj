import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { PageIntro } from "../components/Shell";
import {
  NODES,
  STATIONS,
  WALKWAYS,
  nodeById,
  routeMeters,
  routeThrough,
  type Route,
} from "../lib/backstage";
import type { Plan } from "../lib/planStore";
import {
  ENTRANCE_NODE,
  EXIT_NODE,
  fmt,
  schedule,
  travelFor,
  type Schedule,
} from "../lib/schedule";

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
  const [panelOpen, setPanelOpen] = useState(false);
  const [target, setTarget] = useState(plan.dressStation);
  const [note, setNote] = useState(plan.prepNote);

  const station = plan.dressStation;
  const previewing = panelOpen && target !== station;
  const previewSched = useMemo(
    () => (previewing ? schedule(plan.tasks, target) : null),
    [previewing, plan.tasks, target],
  );
  const shown = previewSched ?? sched;
  const shownStation = previewing ? target : station;

  const stops = stopsFor(person, shown, shownStation);
  const route = routeThrough(stops.map((s) => s.node));
  const savedStops = stopsFor(person, sched, station);
  const savedRoute = routeThrough(savedStops.map((s) => s.node));

  const oldTravel = travelFor(station);
  const newTravel = travelFor(target);
  const oldSec = oldTravel ? oldTravel.in + oldTravel.out : null;
  const newSec = newTravel ? newTravel.in + newTravel.out : null;
  const canSave = previewing && newTravel !== null;

  const openPanel = (preset?: string) => {
    setTarget(preset ?? station);
    setNote(plan.prepNote);
    setPanelOpen(true);
  };
  const cancel = () => {
    setTarget(station);
    setNote(plan.prepNote);
    setPanelOpen(false);
  };
  const saveLocation = () => {
    if (!canSave) return;
    update(() => ({ dressStation: target }));
    setPanelOpen(false);
  };
  const saveNote = () => {
    if (note.trim() === plan.prepNote) return;
    update(() => ({ prepNote: note.trim() }));
  };

  const travelDelta =
    savedRoute && route ? savedRoute.seconds - route.seconds : 0;
  const dressNode = nodeById(shownStation)!;
  const label = (id: string) => nodeById(id)?.label ?? id;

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
              aria-label={`Backstage map. ${NAME[person]}’s route: ${stops.map((s, i) => `${i + 1}. ${label(s.node)}`).join(", ")}. Red dress at ${label(shownStation)}.`}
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
              {/* Walkways */}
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
              {/* Stage */}
              <g className="stage-shape">
                <rect x="71" y="82" width="211" height="129" />
                <text x="176.5" y="146" className="stage-title">
                  MAIN STAGE
                </text>
                <text x="176.5" y="162" className="stage-sub">
                  Scene 4
                </text>
              </g>
              {/* Previous route while previewing a move */}
              {previewing && savedRoute && (
                <path
                  className="route-path route-ghost"
                  d={pathD(savedRoute)}
                />
              )}
              {/* Selected person's route with direction arrows */}
              {route && (
                <path
                  className={`route-path route-${person} ${previewing ? "previewing" : ""}`}
                  d={pathD(route)}
                  markerMid={`url(#arrow-${person})`}
                  markerEnd={`url(#arrow-${person})`}
                />
              )}
              {/* Exits, entrances and stations */}
              {NODES.filter((n) => n.kind !== "junction").map((n) => {
                const w = n.label.length * 4.6 + 14;
                const isDress = n.id === shownStation;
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
              {/* Numbered stops in task order */}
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
              {/* The red dress: select it to open its details panel */}
              <g
                className={`dress-marker ${panelOpen ? "open" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={`Red dress at ${label(shownStation)}. ${panelOpen ? "Close" : "Open"} details`}
                aria-expanded={panelOpen}
                aria-controls="dress-panel"
                transform={`translate(${dressNode.x} ${dressNode.y + (dressNode.y > 280 ? -24 : 24)})`}
                onClick={() => (panelOpen ? cancel() : openPanel())}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (panelOpen) cancel();
                    else openPanel();
                  }
                }}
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
              className={`impact ${travelDelta > 0 || (!previewing && station !== "booth2") ? "positive" : ""}`}
            >
              {previewing
                ? travelDelta === 0
                  ? "±0 sec"
                  : `${travelDelta > 0 ? "−" : "+"}${Math.abs(travelDelta)} sec`
                : `${fmt(route?.seconds ?? 0)}`}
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
          {panelOpen ? (
            <section
              id="dress-panel"
              className="dress-panel"
              aria-label="Red dress details"
            >
              <p className="eyebrow">Red dress · details</p>
              <p className="dress-current">
                Current station: <b>{label(station)}</b>
              </p>
              <label className="form-field">
                <span>Preparation note</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <div className="panel-actions">
                <button
                  className="cancel-button"
                  onClick={saveNote}
                  disabled={note.trim() === plan.prepNote}
                >
                  Save note
                </button>
              </div>
              <label className="form-field">
                <span>Move to station</span>
                <select
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  {STATIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                      {s.id === station ? " (current)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              {previewing && (
                <div
                  className={`move-preview ${newTravel ? "" : "blocked"}`}
                  role="status"
                >
                  {newTravel ? (
                    <>
                      <b>Preview: {label(target)}</b>
                      <span>
                        Maya’s travel {fmt(oldSec ?? 0)} → {fmt(newSec ?? 0)} (
                        {(oldSec ?? 0) - (newSec ?? 0) >= 0 ? "−" : "+"}
                        {Math.abs((oldSec ?? 0) - (newSec ?? 0))} sec) · exit →
                        station {newTravel.in}s, station → entrance{" "}
                        {newTravel.out}s
                      </span>
                      {previewSched && (
                        <span>
                          Buffer {fmt(sched.buffer)} →{" "}
                          {fmt(previewSched.buffer)}
                          {previewSched.buffer < 0 ? " over" : ""}
                        </span>
                      )}
                    </>
                  ) : (
                    <b>No walkable route to this station</b>
                  )}
                </div>
              )}
              <div className="panel-actions">
                <button className="cancel-button" onClick={cancel}>
                  Cancel
                </button>
                <button
                  className="save-button"
                  onClick={saveLocation}
                  disabled={!canSave}
                >
                  Save location
                </button>
              </div>
            </section>
          ) : (
            <>
              <button
                className="primary-button"
                onClick={() =>
                  openPanel(station === "stationA" ? "booth2" : "stationA")
                }
              >
                <Icon name="pin" size={18} />
                {station === "stationA"
                  ? "Return dress to Booth 2"
                  : "Move dress closer to Station A"}
              </button>
              <p className="button-caption">
                {station === "booth2"
                  ? "Preview the shorter route, then save to update the sequence."
                  : `Dress at ${label(station)} · ${sched.travel} sec of travel in the sequence.`}
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
