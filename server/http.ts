// HTTP handlers for the plan API. Used by both the Vite middleware plugin
// and the standalone Node server. Endpoints:
//   GET  /api/health          — liveness, revision, connected devices
//   GET  /api/plan            — current plan (JSON)
//   PUT  /api/plan            — write a newer revision; broadcasts to subscribers
//   GET  /api/plan/events     — Server-Sent Events (plan + presence)
import type { IncomingMessage, ServerResponse } from "node:http";
import { store } from "./store.ts";

function cors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function sseWrite(res: ServerResponse, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function readBody(req: IncomingMessage, limit = 1_000_000): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > limit) {
        req.destroy();
        reject(new Error("body too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

/** Handle an API request. Returns true when the request was for /api/*. */
export function handleApi(req: IncomingMessage, res: ServerResponse): boolean {
  const url = (req.url ?? "").split("?")[0];
  if (!url.startsWith("/api/")) return false;

  cors(req, res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }

  if (url === "/api/health" && req.method === "GET") {
    json(res, 200, {
      ok: true,
      service: "quickchange",
      rev: store.current?.rev ?? 0,
      devices: store.getDevices(),
      uptime: Math.round((Date.now() - store.startedAt) / 1000),
    });
    return true;
  }

  if (url === "/api/plan" && req.method === "GET") {
    json(res, 200, store.current);
    return true;
  }

  if (url === "/api/plan" && req.method === "PUT") {
    readBody(req)
      .then((raw) => {
        let incoming: unknown;
        try {
          incoming = JSON.parse(raw);
        } catch {
          json(res, 400, { ok: false, reason: "invalid json" });
          return;
        }
        const result = store.put(incoming);
        if (result.ok === true) {
          json(res, 200, { ok: true, rev: result.plan.rev });
        } else {
          json(res, result.reason === "stale" ? 409 : 400, {
            ok: false,
            reason: result.reason,
            plan: result.plan,
            rev: result.plan?.rev ?? 0,
          });
        }
      })
      .catch(() => json(res, 400, { ok: false, reason: "bad body" }));
    return true;
  }

  if (url === "/api/plan/events" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 2000\n\n");
    sseWrite(res, "plan", store.current);
    store.join();
    sseWrite(res, "presence", { devices: store.getDevices() });

    const offPlan = store.subscribePlan((plan) => sseWrite(res, "plan", plan));
    const offPresence = store.subscribePresence((p) =>
      sseWrite(res, "presence", p),
    );
    const ping = setInterval(() => res.write(": ping\n\n"), 15000);

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      clearInterval(ping);
      offPlan();
      offPresence();
      store.leave();
    };
    req.on("close", close);
    res.on("close", close);
    return true;
  }

  json(res, 404, { ok: false, reason: "not found" });
  return true;
}
