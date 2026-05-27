import { defineConfig } from "vite";

/** GitHub Pages: https://redelefant-mr-e.github.io/lucide-webflow/ */
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/lucide-webflow/" : "/",
  root: ".",
  server: {
    port: 5173,
    open: true,
  },
}));
