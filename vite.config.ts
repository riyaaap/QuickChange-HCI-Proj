import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// allowedHosts: true lets the preview be opened through a public tunnel
// (e.g. *.trycloudflare.com) during user testing.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
});
