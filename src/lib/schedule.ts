// Scheduling logic for one quick change: dependencies, travel, crew
// conflicts and buffer against the performer's entrance window.
import type { Task } from "../data";
import { shortestRoute } from "./backstage";

export const CHANGE_WINDOW = 40; // seconds Maya has between exit and entrance
export const PERFORMER = "Maya";
export const EXIT_NODE = "slExit";
export const ENTRANCE_NODE = "usCenter";

export type Commitment = {
  person: string;
  label: string;
  from: number;
  to: number;
};

/** Work crew members already have around this change. */
export const COMMITMENTS: Commitment[] = [
  { person: "Sam", label: "Joe · prop handoff", from: 0, to: 16 },
];

export type ScheduledTask = Task & { end: number };

export type Conflict = {
  taskId: string;
  taskName: string;
  person: string;
  /** What the task collides with: a commitment or another task. */
  withLabel: string;
  until: number;
  overlap: number;
};

export type Schedule = {
  tasks: ScheduledTask[];
  travelIn: number; // exit → dress station
  travelOut: number; // dress station → entrance
  travel: number;
  finish: number; // performer ready at the entrance
  buffer: number; // window − finish
  conflicts: Conflict[];
  reachable: boolean;
};

export function travelFor(station: string) {
  const a = shortestRoute(EXIT_NODE, station);
  const b = shortestRoute(station, ENTRANCE_NODE);
  if (!a || !b) return null;
  return { in: a.seconds, out: b.seconds };
}

/**
 * Place every task on the timeline:
 *  - a task never starts before its `start` value;
 *  - a task with `after` starts once that task ends;
 *  - an "in sequence" task without `after` follows the previous task in the
 *    plan (so new steps chain on), an "alongside" one runs in parallel;
 *  - performer tasks at the station wait for her to walk there.
 */
export function schedule(tasks: Task[], dressStation: string): Schedule {
  const travel = travelFor(dressStation);
  const travelIn = travel?.in ?? 0;
  const travelOut = travel?.out ?? 0;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = new Map<string, ScheduledTask>();
  const visiting = new Set<string>();

  const place = (t: Task, index: number): ScheduledTask => {
    const cached = done.get(t.id);
    if (cached) return cached;
    visiting.add(t.id);
    let start = Math.max(0, Number(t.start) || 0);
    let depId = t.after;
    if (!depId && t.mode === "sequence" && index > 0) {
      depId = tasks[index - 1]?.id;
    }
    const dep = depId ? byId.get(depId) : undefined;
    if (dep && !visiting.has(dep.id)) {
      const d = place(dep, tasks.indexOf(dep));
      start = Math.max(start, d.end);
    }
    if (t.assignees.includes(PERFORMER)) start = Math.max(start, travelIn);
    const out = { ...t, start, end: start + Math.max(1, t.duration) };
    visiting.delete(t.id);
    done.set(t.id, out);
    return out;
  };
  const placed = tasks.map((t, i) => place(t, i));

  const lastEnd = placed.reduce((m, t) => Math.max(m, t.end), travelIn);
  const finish = lastEnd + travelOut;
  return {
    tasks: placed,
    travelIn,
    travelOut,
    travel: travelIn + travelOut,
    finish,
    buffer: CHANGE_WINDOW - finish,
    conflicts: findConflicts(placed),
    reachable: travel !== null,
  };
}

export function findConflicts(
  tasks: ScheduledTask[],
  commitments: Commitment[] = COMMITMENTS,
): Conflict[] {
  const out: Conflict[] = [];
  for (const t of tasks) {
    for (const c of commitments) {
      if (!t.assignees.includes(c.person)) continue;
      const overlap = Math.min(t.end, c.to) - Math.max(t.start, c.from);
      if (overlap > 0)
        out.push({
          taskId: t.id,
          taskName: t.name,
          person: c.person,
          withLabel: c.label,
          until: c.to,
          overlap,
        });
    }
  }
  // The same person booked on two tasks at once.
  for (let i = 0; i < tasks.length; i++)
    for (let j = i + 1; j < tasks.length; j++) {
      const a = tasks[i];
      const b = tasks[j];
      const overlap = Math.min(a.end, b.end) - Math.max(a.start, b.start);
      if (overlap <= 0) continue;
      for (const p of a.assignees)
        if (b.assignees.includes(p)) {
          const later = a.start >= b.start ? a : b;
          const earlier = later === a ? b : a;
          out.push({
            taskId: later.id,
            taskName: later.name,
            person: p,
            withLabel: earlier.name,
            until: earlier.end,
            overlap,
          });
        }
    }
  return out;
}

export function fmt(sec: number) {
  const s = Math.abs(Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtSigned(sec: number) {
  return `${sec >= 0 ? "+" : "−"}${fmt(sec)}`;
}
