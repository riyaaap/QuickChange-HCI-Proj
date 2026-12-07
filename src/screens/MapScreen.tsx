import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, MouseEvent, PointerEvent } from "react";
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
import type { MapItem, Plan, StageSettings } from "../lib/planStore";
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
type PendingMapItem = Pick<MapItem, "name" | "kind">;

const itemWidth = (name: string) => Math.min(100, Math.max(38, name.length * 4.4 + 16));

function mapPoint(svg: SVGSVGElement, event: PointerEvent | MouseEvent) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(matrix.inverse());
}

function boundedItem(item: MapItem): MapItem {
  const halfWidth = itemWidth(item.name) / 2;
  return {
    ...item,
    x: Math.max(halfWidth + 3, Math.min(337 - halfWidth, item.x)),
    y: Math.max(12, Math.min(318, item.y)),
  };
}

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
  const [stageDraft, setStageDraft] = useState<StageSettings>(plan.stage);
  const [newItemName, setNewItemName] = useState("");
  const [newItemKind, setNewItemKind] = useState<MapItem["kind"]>("location");
  const [pendingItem, setPendingItem] = useState<PendingMapItem | null>(null);
  const [mapItems, setMapItems] = useState(plan.mapItems);
  const mapItemsRef = useRef(mapItems);
  const mapSvgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number } | null>(null);

  useEffect(() => {
    setStageDraft(plan.stage);
  }, [plan.stage]);
  useEffect(() => {
    setMapItems(plan.mapItems);
    mapItemsRef.current = plan.mapItems;
  }, [plan.mapItems]);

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
  const stageChanged =
    stageDraft.width !== plan.stage.width ||
    stageDraft.height !== plan.stage.height ||
    stageDraft.shape !== plan.stage.shape;
  const saveStage = () => {
    if (stageChanged) update(() => ({ stage: stageDraft }));
  };
  const startPlacement = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newItemName.trim();
    if (!name) return;
    setPendingItem({ name, kind: newItemKind });
    setNewItemName("");
  };
  const placePendingItem = (event: MouseEvent<SVGSVGElement>) => {
    if (!pendingItem || (event.target as Element).closest("[data-map-item]"))
      return;
    const svg = mapSvgRef.current;
    const point = svg && mapPoint(svg, event);
    if (!point) return;
    const item = boundedItem({
      ...pendingItem,
      id: `map-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x: point.x,
      y: point.y,
    });
    mapItemsRef.current = [...mapItemsRef.current, item];
    setMapItems(mapItemsRef.current);
    update((p) => ({ mapItems: [...p.mapItems, item] }));
    setPendingItem(null);
  };
  const moveItem = (id: string, x: number, y: number) => {
    mapItemsRef.current = mapItemsRef.current.map((item) =>
      item.id === id ? boundedItem({ ...item, x, y }) : item,
    );
    setMapItems(mapItemsRef.current);
  };
  const finishDragging = (event: PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    update(() => ({ mapItems: mapItemsRef.current }));
  };
  const removeMapItem = (id: string) => {
    mapItemsRef.current = mapItemsRef.current.filter((item) => item.id !== id);
    setMapItems(mapItemsRef.current);
    update((p) => ({ mapItems: p.mapItems.filter((item) => item.id !== id) }));
  };
  const nudgeMapItem = (item: MapItem, key: string) => {
    const distance = 5;
    const offset =
      key === "ArrowLeft"
        ? [-distance, 0]
        : key === "ArrowRight"
          ? [distance, 0]
          : key === "ArrowUp"
            ? [0, -distance]
            : [0, distance];
    moveItem(item.id, item.x + offset[0], item.y + offset[1]);
    update(() => ({ mapItems: mapItemsRef.current }));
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
          <section className={`map-board ${pendingItem ? "placing-item" : ""}`}>
            <div className="map-grid" />
            <svg
              ref={mapSvgRef}
              className="map-drawing"
              viewBox="0 0 340 330"
              role="img"
              aria-label={`Backstage map. ${NAME[person]}’s route: ${stops.map((s, i) => `${i + 1}. ${label(s.node)}`).join(", ")}. Red dress at ${label(shownStation)}. ${mapItems.length} custom map items.`}
              onClick={placePendingItem}
              onPointerMove={(event) => {
                if (dragRef.current?.pointerId !== event.pointerId) return;
                const point = mapPoint(event.currentTarget, event);
                if (point) moveItem(dragRef.current.id, point.x, point.y);
              }}
              onPointerUp={finishDragging}
              onPointerCancel={finishDragging}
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
                {stageDraft.shape === "oval" ? (
                  <ellipse
                    cx="176.5"
                    cy="146.5"
                    rx={stageDraft.width / 2}
                    ry={stageDraft.height / 2}
                  />
                ) : (
                  <rect
                    x={176.5 - stageDraft.width / 2}
                    y={146.5 - stageDraft.height / 2}
                    width={stageDraft.width}
                    height={stageDraft.height}
                    rx={stageDraft.shape === "rounded" ? 22 : 0}
                  />
                )}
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
              {mapItems.map((item) => {
                const width = itemWidth(item.name);
                return (
                  <g
                    key={item.id}
                    data-map-item
                    className={`custom-map-item custom-map-${item.kind}`}
                    transform={`translate(${item.x} ${item.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.name}, custom ${item.kind}. Drag to move; use arrow keys to nudge.`}
                    onPointerDown={(event: PointerEvent<SVGGElement>) => {
                      event.preventDefault();
                      event.stopPropagation();
                      dragRef.current = {
                        id: item.id,
                        pointerId: event.pointerId,
                      };
                      mapSvgRef.current?.setPointerCapture(event.pointerId);
                    }}
                    onKeyDown={(event) => {
                      if (event.key.startsWith("Arrow")) {
                        event.preventDefault();
                        nudgeMapItem(item, event.key);
                      }
                    }}
                  >
                    <title>{`${item.name} · ${item.kind}. Drag to move.`}</title>
                    <rect x={-width / 2} y="-10" width={width} height="20" rx="6" />
                    <text y="3">{item.name}</text>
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
          <section className="map-editor" aria-label="Customize backstage map">
            <p className="eyebrow">Customize map</p>
            <h3>Stage size & shape</h3>
            <label className="form-field stage-size-field">
              <span>Width · {stageDraft.width} units</span>
              <input
                type="range"
                min="150"
                max="255"
                value={stageDraft.width}
                onChange={(e) =>
                  setStageDraft({ ...stageDraft, width: Number(e.target.value) })
                }
              />
            </label>
            <label className="form-field stage-size-field">
              <span>Depth · {stageDraft.height} units</span>
              <input
                type="range"
                min="85"
                max="175"
                value={stageDraft.height}
                onChange={(e) =>
                  setStageDraft({ ...stageDraft, height: Number(e.target.value) })
                }
              />
            </label>
            <label className="form-field">
              <span>Stage shape</span>
              <select
                value={stageDraft.shape}
                onChange={(e) =>
                  setStageDraft({
                    ...stageDraft,
                    shape: e.target.value as StageSettings["shape"],
                  })
                }
              >
                <option value="rectangle">Rectangle</option>
                <option value="rounded">Rounded rectangle</option>
                <option value="oval">Oval</option>
              </select>
            </label>
            <button
              className="save-button stage-save"
              onClick={saveStage}
              disabled={!stageChanged}
            >
              Save stage
            </button>
            <div className="map-item-editor">
              <h3>Add a location or object</h3>
              <p>Choose a spot on the map to place it.</p>
              <form onSubmit={startPlacement}>
                <label className="form-field">
                  <span>Name</span>
                  <input
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    maxLength={20}
                    placeholder="e.g. Prop table"
                    list="map-item-suggestions"
                  />
                  <datalist id="map-item-suggestions">
                    <option value="Costume rack" />
                    <option value="Prop table" />
                    <option value="Quick-change booth" />
                    <option value="Bench" />
                    <option value="Entrance" />
                    <option value="Exit" />
                  </datalist>
                </label>
                <label className="form-field">
                  <span>Type</span>
                  <select
                    value={newItemKind}
                    onChange={(e) =>
                      setNewItemKind(e.target.value as MapItem["kind"])
                    }
                  >
                    <option value="location">Location</option>
                    <option value="object">Object / prop</option>
                  </select>
                </label>
                <button className="primary-button" disabled={!newItemName.trim()}>
                  {pendingItem ? "Choose another item" : "Place on map"}
                </button>
              </form>
              {pendingItem && (
                <div className="placement-hint" role="status">
                  Click the map to place “{pendingItem.name}”.
                  <button onClick={() => setPendingItem(null)}>Cancel</button>
                </div>
              )}
              {mapItems.length > 0 && (
                <ul className="custom-map-list" aria-label="Custom map items">
                  {mapItems.map((item) => (
                    <li key={item.id}>
                      <span>
                        <b>{item.name}</b>
                        <small>{item.kind === "location" ? "Location" : "Object / prop"}</small>
                      </span>
                      <button
                        className="delete-map-item"
                        aria-label={`Remove ${item.name} from map`}
                        onClick={() => removeMapItem(item.id)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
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
