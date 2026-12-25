import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: { output: { manualChunks: { http: ["axios"] } } },
  },
  server: {
    proxy: {
      "/api":
        loadEnv(mode, process.cwd(), "API_TARGET").API_TARGET ||
        "http://localhost:3000",
    },
  },
}));
