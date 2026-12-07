// Standalone demo server: plan API + the built frontend, one process.
//   npm run build && npm start
//   npm run demo
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleApi } from "./http.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || "0.0.0.0";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function lanAddresses() {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const info of list ?? []) {
      if (info.internal || info.family !== "IPv4") continue;
      out.push(info.address);
    }
  }
  return out;
}

function sendFile(res: http.ServerResponse, file: string) {
  const ext = path.extname(file).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", TYPES[ext] ?? "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse) {
  if (!fs.existsSync(dist)) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end(
      "Frontend is not built yet. Run npm run build (or npm run demo) first.\n",
    );
    return;
  }
  const raw = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const safe = path.normalize(raw).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(dist, safe === "/" ? "index.html" : safe);
  if (
    file.startsWith(dist) &&
    fs.existsSync(file) &&
    fs.statSync(file).isFile()
  ) {
    sendFile(res, file);
    return;
  }
  // Hash-router app: unknown paths get the SPA shell.
  sendFile(res, path.join(dist, "index.html"));
}

const server = http.createServer((req, res) => {
  if (handleApi(req, res)) return;
  serveStatic(req, res);
});

server.listen(PORT, HOST, () => {
  const lans = lanAddresses();
  const lines = [
    "",
    "  QuickChange is running",
    `  Local:    http://localhost:${PORT}`,
    ...lans.map((ip) => `  Network:  http://${ip}:${PORT}`),
    `  Health:   http://localhost:${PORT}/api/health`,
    "",
    "  Demo: open a Network URL in Chrome on this laptop, then open the",
    "  same URL on an iPad or second laptop on the same Wi-Fi. Edits",
    "  (assignments, timings, dress location, notes) appear live.",
    lans.length === 0
      ? "  No LAN address found — check Wi-Fi, or share a hotspot from this laptop."
      : "",
  ].filter((l) => l !== undefined);
  console.log(lines.join("\n"));
});
