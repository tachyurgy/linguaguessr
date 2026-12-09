import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Multi-page build: index.html plus one static landing page per SEO slug
// (written by scripts/build_pages.py, listed in scripts/pages.json).
const pages = JSON.parse(readFileSync(resolve(__dirname, "scripts/pages.json"), "utf8"));
const input = { main: resolve(__dirname, "index.html") };
for (const slug of pages) input[slug] = resolve(__dirname, slug, "index.html");

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", sourcemap: false, rollupOptions: { input } },
});
