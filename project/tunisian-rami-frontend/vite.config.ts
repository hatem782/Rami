import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
const allowedHosts = [
  "rami.hatem-bc-projects.space",
  ".hatem-bc-projects.space",
  "localhost",
];

export default defineConfig({
  plugins: [react()],
  // Keep optimized deps off the dotted `node_modules/.vite` path so proxies that
  // deny dot-segments (e.g. nginx `location ~ /\.`) don't 403 them.
  cacheDir: "vite-cache",
  server: {
    port: 5433,
    host: true,
    allowedHosts,
  },
  preview: {
    port: 5321,
    host: true,
    allowedHosts,
  },
});
