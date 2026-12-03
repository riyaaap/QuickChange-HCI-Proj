assignment instructions: https://docs.google.com/document/d/1cfrxgHMlFfXeXybADRh1FuGOCThVNYmx-hNoeDMWHwo/edit?tab=t.0 

# QuickChange

Coordinate theater costume quick changes with shared task timelines, crew assignments,
backstage locations, and rehearsal timing.

UI is reconstructed from our Figma Make prototype
(https://spline-radius-33709731.figma.site/).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
# or
npm run build && npm run preview   # http://localhost:4173
```

### Laptops and iPads (live sync)

`npm run dev` and `npm run preview` listen on your network and include the
shared plan backend (`server/planSync.ts`). Open the "Network" URL Vite prints
(e.g. `http://192.168.1.20:5173`) on every device; edits to tasks, the dress
location and the preparation note show up on the other devices without
refreshing. Plans are also saved in each browser's localStorage, and the
server keeps its copy in `.data/plan.json` (git-ignored).

Handy pages: `#/hello` (Hello World), `#/styles` (style guide).

Stack: Vite + React 19 + TypeScript + Tailwind CSS v4 (plus hand-written component CSS in `src/styles/`).
