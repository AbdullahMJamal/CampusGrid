import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 4317,
    strictPort: true,
    host: "0.0.0.0",
    // Cursor / cloud port-forward URLs use non-localhost Host headers.
    // Without this, Vite 6 returns 403 "Blocked request. This host is not allowed."
    allowedHosts: true,
  },
});
