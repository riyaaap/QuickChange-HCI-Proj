import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { planSync } from "./server/planSync.ts";

// host/allowedHosts let laptops and iPads on the same network open the app
// (e.g. http://<laptop-ip>:5173); planSync adds the shared plan backend.
export default defineConfig({
  plugins: [react(), tailwindcss(), planSync()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
});
