// Shared plan state.
//  - Saved to localStorage so edits survive a reload in the same browser.
//  - Synced live between tabs (storage event) and between devices through the
//    plan backend (/api/plan, server/planSync.ts) using Server-Sent Events.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DRESS_STATION,
  DEFAULT_PREP_NOTE,
  DEFAULT_VERSION,
  INITIAL_TASKS,
  type Task,
} from "../data";

export type Plan = {
  tasks: Task[];
  dressStation: string;
  prepNote: string;
  version: number;
  rev: number; // last-change timestamp, newest wins
  by: string; // client that made the last change
};

const STORAGE_KEY = "quickchange:plan:v2";
const API = "/api/plan";
export const CLIENT_ID = Math.random().toString(36).slice(2, 10);

export const DEFAULT_PLAN: Plan = {
  tasks: INITIAL_TASKS,
  dressStation: DEFAULT_DRESS_STATION,
  prepNote: DEFAULT_PREP_NOTE,
  version: DEFAULT_VERSION,
  rev: 0,
  by: "",
};

function isPlan(p: unknown): p is Plan {
  return (
    !!p &&
    typeof p === "object" &&
    Array.isArray((p as Plan).tasks) &&
    typeof (p as Plan).dressStation === "string"
  );
}

function loadLocal(): Plan {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const p = raw ? JSON.parse(raw) : null;
    return isPlan(p) ? { ...DEFAULT_PLAN, ...p } : DEFAULT_PLAN;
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

export function usePlan() {
  const [plan, setPlanState] = useState<Plan>(loadLocal);
  const [status, setStatus] = useState<SyncStatus>("connecting");
  const planRef = useRef(plan);
  planRef.current = plan;

  const accept = useCallback((incoming: unknown) => {
    if (!isPlan(incoming)) return;
    if (incoming.rev <= planRef.current.rev) return;
    planRef.current = incoming;
    saveLocal(incoming);
    setPlanState(incoming);
  }, []);

  const push = useCallback((p: Plan) => {
    fetch(API, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    }).catch(() => setStatus("offline"));
  }, []);

  /** Apply a change. `bump` creates a new plan version. */
  const update = useCallback(
    (change: (p: Plan) => Partial<Plan>, bump = true) => {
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
      push(next);
    },
    [push],
  );

  const reset = useCallback(() => {
    update(() => ({ ...DEFAULT_PLAN }), false);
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
    const es = new EventSource(`${API}/events`);
    es.addEventListener("plan", (e) => {
      setStatus("live");
      try {
        const server = JSON.parse((e as MessageEvent).data);
        if (!isPlan(server) || server.rev < planRef.current.rev) {
          // Server is behind this browser (e.g. edits made offline): share ours.
          if (planRef.current.rev > 0) push(planRef.current);
          return;
        }
        accept(server);
      } catch {
        /* ignore */
      }
    });
    es.onerror = () => setStatus("offline");
    return () => es.close();
  }, [accept, push]);

  return { plan, update, reset, status };
}
