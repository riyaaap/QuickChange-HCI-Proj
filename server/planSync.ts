// Vite plugin: mounts the shared plan API into `npm run dev` and
// `npm run preview`, so live sync works without a second process.
import type { Plugin } from "vite";
import { handleApi } from "./http.ts";

export function planSync(): Plugin {
  return {
    name: "quickchange-plan-sync",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!handleApi(req, res)) next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!handleApi(req, res)) next();
      });
    },
  };
}
