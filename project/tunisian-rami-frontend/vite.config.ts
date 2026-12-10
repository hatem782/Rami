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
