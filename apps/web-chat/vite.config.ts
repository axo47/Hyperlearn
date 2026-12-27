import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    // The address registered at Google, so another port would not work.
    port: 5174,
    strictPort: true,
    proxy: {
      // The API compares the page's address with the one in `Host`, which must stay unchanged.
      "/api": { target: "http://127.0.0.1:8000", changeOrigin: false },
    },
  },
  test: { environment: "jsdom", globals: true },
});
