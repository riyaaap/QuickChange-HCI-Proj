assignment instructions: https://docs.google.com/document/d/1cfrxgHMlFfXeXybADRh1FuGOCThVNYmx-hNoeDMWHwo/edit?tab=t.0

# QuickChange

Coordinate theater costume quick changes with shared task timelines, crew assignments,
backstage locations, and rehearsal timing.

UI is reconstructed from our Figma Make prototype
(https://spline-radius-33709731.figma.site/).

## Demo day (sync across devices)

On **one laptop**, in this folder:

```bash
npm install
npm run demo
```

That builds the site and starts the backend plus the frontend on port 4173
(or `$PORT`). The terminal prints a **Network** URL, for example
`http://192.168.1.20:4173`.

1. Open that Network URL in Chrome on the laptop.
2. Open the **same** URL in Chrome on an iPad or a second laptop.
3. Both devices should show “2 devices live” in the left sidebar.
4. Change a task assignment or timing on Sequence, or move the red dress on
   Map, or edit the preparation note. The other device updates in about a
   second, without refreshing.
5. “Reset saved plan to the starting version” (My tasks) resets every device.

Handy pages: `#/hello` (Hello World), `#/styles` (style guide).

### If the second device cannot open the page

- **Same network.** Phone-hotspot the laptop and join the iPad to that hotspot
  if campus Wi-Fi isolates clients from each other.
- **macOS firewall.** The first time you start the server, macOS may ask
  whether to allow Node (or Terminal) to accept incoming connections. Click
  Allow. System Settings → Network → Firewall → Options, if you missed the
  prompt.
- **Use the Network URL, not localhost.** `http://localhost:4173` only works
  on the laptop that is running the server.
- **Check the server is up.** On the laptop, open
  `http://localhost:4173/api/health`. You should see `"ok": true`.
- **Windows / Linux firewall.** Allow inbound TCP on port 4173 if the OS
  blocks it.

`npm start` serves an already-built `dist/` (run `npm run build` first).
`npm run preview` still works if you prefer Vite’s preview server; it uses
the same plan API.

## Everyday development

```bash
npm install
npm run dev      # http://localhost:5173  (live reload + the same plan API)
```

Edits are saved in the browser (`localStorage`) and in `.data/plan.json` on
the laptop running the server (that folder is git-ignored).

To point a build at a separately hosted backend later, set `VITE_API_URL`
(for example `https://quickchange.example.com`) when you run `npm run build`.
The default is same-origin, which is what you want on demo day.

Stack: Vite + React 19 + TypeScript + Tailwind CSS v4 (plus hand-written
component CSS in `src/styles/`). The demo server in `server/` is plain Node
(no extra packages): a JSON plan file, a small REST API, and live updates
over Server-Sent Events.
