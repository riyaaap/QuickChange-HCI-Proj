// Plan backend with real-time subscriptions, mounted into the Vite dev and
// preview servers. Every browser subscribes to /api/plan/events (Server-Sent
// Events); a PUT to /api/plan stores the plan and pushes it to every
// subscriber, so laptops and iPads on the same server see edits instantly.
import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

type Plan = { rev: number; [key: string]: unknown };

const DATA_FILE = path.resolve(process.cwd(), ".data/plan.json");

function load(): Plan | null {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return null;
  }
}

function save(plan: Plan) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(plan, null, 2));
}

export function planSync(): Plugin {
  let current = load();
  const clients = new Set<ServerResponse>();

  const send = (res: ServerResponse, plan: Plan | null) =>
    res.write(`event: plan\ndata: ${JSON.stringify(plan)}\n\n`);

  const handler = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const url = (req.url ?? "").split("?")[0];
    if (url === "/api/plan/events" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.write("retry: 2000\n\n");
      send(res, current);
      clients.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 20000);
      req.on("close", () => {
        clearInterval(ping);
        clients.delete(res);
      });
      return;
    }
    if (url === "/api/plan" && req.method === "GET") {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(current));
      return;
    }
    if (url === "/api/plan" && req.method === "PUT") {
      let body = "";
      req.on("data", (c) => {
        body += c;
        if (body.length > 1_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          const plan = JSON.parse(body) as Plan;
          if (typeof plan?.rev !== "number") throw new Error("bad plan");
          if (!current || plan.rev > current.rev) {
            current = plan;
            save(plan);
            for (const c of clients) send(c, current);
          }
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: true, rev: current?.rev }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }
    next();
  };

  return {
    name: "quickchange-plan-sync",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
