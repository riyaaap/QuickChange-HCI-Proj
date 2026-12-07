// Shared plan store used by the Vite plugin and the standalone server.
// The current plan is kept in memory and written to .data/plan.json so it
// survives a restart. Subscribers (SSE connections) are notified on every
// accepted write and whenever the number of connected devices changes.
import fs from "node:fs";
import path from "node:path";

export type Plan = {
  tasks: unknown[];
  dressStation: string;
  prepNote: string;
  version: number;
  rev: number;
  by: string;
  rehearsalNote?: string;
  rehearsalReview?: unknown;
};

export type Presence = { devices: number };

const DATA_FILE = path.resolve(process.cwd(), ".data/plan.json");

function isPlan(p: unknown): p is Plan {
  return (
    !!p &&
    typeof p === "object" &&
    Array.isArray((p as Plan).tasks) &&
    typeof (p as Plan).dressStation === "string" &&
    typeof (p as Plan).rev === "number"
  );
}

function readFile(): Plan | null {
  try {
    const p = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return isPlan(p) ? p : null;
  } catch {
    return null;
  }
}

function writeFile(plan: Plan) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(plan, null, 2));
}

export type PlanListener = (plan: Plan | null) => void;
export type PresenceListener = (presence: Presence) => void;

class PlanStore {
  current: Plan | null = readFile();
  readonly startedAt = Date.now();
  private readonly planListeners = new Set<PlanListener>();
  private readonly presenceListeners = new Set<PresenceListener>();
  private devices = 0;

  getDevices() {
    return this.devices;
  }

  subscribePlan(fn: PlanListener) {
    this.planListeners.add(fn);
    return () => this.planListeners.delete(fn);
  }

  subscribePresence(fn: PresenceListener) {
    this.presenceListeners.add(fn);
    return () => this.presenceListeners.delete(fn);
  }

  join() {
    this.devices += 1;
    this.emitPresence();
    return this.devices;
  }

  leave() {
    this.devices = Math.max(0, this.devices - 1);
    this.emitPresence();
    return this.devices;
  }

  /** Accept a plan only when its revision is strictly newer. */
  put(
    incoming: unknown,
  ):
    | { ok: true; plan: Plan }
    | { ok: false; reason: string; plan: Plan | null } {
    if (!isPlan(incoming))
      return { ok: false, reason: "bad plan", plan: this.current };
    if (this.current && incoming.rev <= this.current.rev) {
      return { ok: false, reason: "stale", plan: this.current };
    }
    this.current = incoming;
    writeFile(incoming);
    for (const fn of this.planListeners) fn(incoming);
    return { ok: true, plan: incoming };
  }

  private emitPresence() {
    const presence = { devices: this.devices };
    for (const fn of this.presenceListeners) fn(presence);
  }
}

export const store = new PlanStore();
