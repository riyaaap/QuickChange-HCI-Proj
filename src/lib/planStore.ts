// Shared plan state.
//  - Saved to localStorage so edits survive a reload in the same browser.
//  - Synced live between tabs (storage event) and between devices through
//    the plan backend (/api/plan) using Server-Sent Events.
//  - VITE_API_URL, if set, points the client at a hosted backend; otherwise
//    requests go to the same origin (dev, preview, or `npm start`).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DRESS_STATION,
  DEFAULT_PREP_NOTE,
  DEFAULT_VERSION,
  INITIAL_TASKS,
  type Task,
} from "../data";
import type { RehearsalEntry } from "../screens/RehearsalScreen";

export const DEFAULT_REHEARSAL_NOTE =
  "Boot heel caught on trouser hem. Try boots off while Alex prepares dress.";

export type StageSettings = {
  width: number;
  height: number;
  shape: "rectangle" | "rounded" | "oval";
};

export type MapItem = {
  id: string;
  name: string;
  kind: "location" | "object";
  x: number;
  y: number;
};

export type Plan = {
  tasks: Task[];
  dressStation: string;
  stage: StageSettings;
  mapItems: MapItem[];
  prepNote: string;
  version: number;
  rev: number; // last-change timestamp, newest wins
  by: string; // client that made the last change
  rehearsalNote: string;
  rehearsalReview: RehearsalEntry[];
};

const STORAGE_KEY = "quickchange:plan:v2";
const API_BASE = String(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
export const API_URL = `${API_BASE}/api/plan`;
export const CLIENT_ID = Math.random().toString(36).slice(2, 10);

export const DEFAULT_PLAN: Plan = {
  tasks: INITIAL_TASKS,
  dressStation: DEFAULT_DRESS_STATION,
  stage: { width: 211, height: 129, shape: "rectangle" },
  mapItems: [],
  prepNote: DEFAULT_PREP_NOTE,
  version: DEFAULT_VERSION,
  rev: 0,
  by: "",
  rehearsalNote: DEFAULT_REHEARSAL_NOTE,
  rehearsalReview: [],
};

function isPlan(p: unknown): p is Plan {
  return (
    !!p &&
    typeof p === "object" &&
    Array.isArray((p as Plan).tasks) &&
    typeof (p as Plan).dressStation === "string"
  );
}

function normalize(p: Plan): Plan {
  const stage = p.stage;
  const validShape =
    stage?.shape === "rectangle" ||
    stage?.shape === "rounded" ||
    stage?.shape === "oval";
  return {
    ...DEFAULT_PLAN,
    ...p,
    stage: {
      width:
        typeof stage?.width === "number"
          ? Math.min(255, Math.max(150, stage.width))
          : DEFAULT_PLAN.stage.width,
      height:
        typeof stage?.height === "number"
          ? Math.min(175, Math.max(85, stage.height))
          : DEFAULT_PLAN.stage.height,
      shape: validShape ? stage.shape : DEFAULT_PLAN.stage.shape,
    },
    mapItems: Array.isArray(p.mapItems)
      ? p.mapItems.filter(
          (item): item is MapItem =>
            !!item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            (item.kind === "location" || item.kind === "object") &&
            typeof item.x === "number" &&
            typeof item.y === "number",
        )
      : [],
    rehearsalNote: p.rehearsalNote ?? DEFAULT_REHEARSAL_NOTE,
    rehearsalReview: Array.isArray(p.rehearsalReview) ? p.rehearsalReview : [],
  };
}

function loadLocal(): Plan {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const p = raw ? JSON.parse(raw) : null;
    return isPlan(p) ? normalize(p) : DEFAULT_PLAN;
  } catch {
    return DEFAULT_PLAN;
  }
}

function saveLocal(p: Plan) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

export type SyncStatus = "connecting" | "live" | "offline";

type ChangeFn = (p: Plan) => Partial<Plan>;

export function usePlan() {
  const [plan, setPlanState] = useState<Plan>(loadLocal);
  const [status, setStatus] = useState<SyncStatus>("connecting");
  const [devices, setDevices] = useState(0);
  const planRef = useRef(plan);
  planRef.current = plan;
  const pendingRef = useRef<{ change: ChangeFn; bump: boolean } | null>(null);

  const accept = useCallback((incoming: unknown) => {
    if (!isPlan(incoming)) return;
    if (incoming.rev <= planRef.current.rev) return;
    const next = normalize(incoming);
    planRef.current = next;
    saveLocal(next);
    setPlanState(next);
  }, []);

  const push = useCallback(
    async (p: Plan) => {
      try {
        const res = await fetch(API_URL, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(p),
        });
        if (res.status === 409) {
          // Someone else saved first. Take their plan, then replay our edit
          // on top with a newer revision so it is not dropped silently.
          const body = await res.json().catch(() => null);
          if (isPlan(body?.plan)) accept(body.plan);
          const pending = pendingRef.current;
          pendingRef.current = null;
          if (pending && body?.plan?.by !== CLIENT_ID) {
            // replay happens in the caller via the returned flag
            return { replay: pending };
          }
          return { replay: null };
        }
        if (!res.ok) throw new Error(String(res.status));
        return { replay: null };
      } catch {
        setStatus("offline");
        return { replay: null };
      }
    },
    [accept],
  );

  /** Apply a change. `bump` creates a new plan version. */
  const update = useCallback(
    (change: ChangeFn, bump = true) => {
      const prev = planRef.current;
      const changed = change(prev);
      const next: Plan = {
        ...prev,
        ...changed,
        version: changed.version ?? prev.version + (bump ? 1 : 0),
        rev: Math.max(Date.now(), prev.rev + 1),
        by: CLIENT_ID,
      };
      planRef.current = next;
      saveLocal(next);
      setPlanState(next);
      pendingRef.current = { change, bump };
      void push(next).then((result) => {
        if (result?.replay) {
          // Recurse once onto the server's newer plan.
          const { change: replay, bump: replayBump } = result.replay;
          pendingRef.current = null;
          const base = planRef.current;
          const again: Plan = {
            ...base,
            ...replay(base),
            version: base.version + (replayBump ? 1 : 0),
            rev: Math.max(Date.now(), base.rev + 1),
            by: CLIENT_ID,
          };
          planRef.current = again;
          saveLocal(again);
          setPlanState(again);
          void push(again);
        }
      });
    },
    [push],
  );

  const reset = useCallback(() => {
    update(() => ({ ...DEFAULT_PLAN, rev: 0, by: "" }), false);
  }, [update]);

  // Other tabs in this browser.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        accept(JSON.parse(e.newValue));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [accept]);

  // Other devices, through the plan backend's real-time stream.
  useEffect(() => {
    if (typeof EventSource === "undefined") {
      setStatus("offline");
      return;
    }
    let es: EventSource | null = null;
    let closed = false;
    let delay = 2000;
    let timer: number | undefined;

    const onPlan = (e: MessageEvent) => {
      setStatus("live");
      delay = 2000;
      try {
        const server = JSON.parse(e.data);
        if (!isPlan(server)) return;
        if (server.rev < planRef.current.rev) {
          // Server is behind this browser (e.g. edits made offline): share ours.
          if (planRef.current.rev > 0) void push(planRef.current);
          return;
        }
        accept(server);
      } catch {
        /* ignore */
      }
    };
    const onPresence = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (typeof data.devices === "number") setDevices(data.devices);
      } catch {
        /* ignore */
      }
      setStatus("live");
    };

    const open = () => {
      if (closed) return;
      es = new EventSource(`${API_URL}/events`);
      es.addEventListener("plan", onPlan);
      es.addEventListener("presence", onPresence);
      es.onerror = () => {
        setStatus("offline");
        // EventSource retries on its own while CONNECTING; if it gives up,
        // open a fresh stream with a little backoff.
        if (closed || !es || es.readyState !== EventSource.CLOSED) return;
        es.close();
        es = null;
        timer = window.setTimeout(open, delay);
        delay = Math.min(delay * 2, 15000);
      };
    };

    open();
    return () => {
      closed = true;
      window.clearTimeout(timer);
      es?.close();
    };
  }, [accept, push]);

  return { plan, update, reset, status, devices };
}
