import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { validateFrontendConfig } from "./src/lib/config";

/**
 * The browser talks to the API through the same-origin `/api` prefix.
 * In development Vite proxies it to the local Fastify server; in production
 * the web host must forward `/api` to the API (or set VITE_API_URL).
 */
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Production builds must fail loudly when cloud authentication is missing.
  if (command === "build" && mode === "production") {
    const config = validateFrontendConfig(env, { production: true });
    if (!config.ok) {
      throw new Error(
        `Invalid production frontend configuration:\n- ${config.issues.join("\n- ")}`
      );
    }
  }

  const apiTarget =
    env.VITE_API_PROXY_TARGET || env.API_PROXY_TARGET || "http://127.0.0.1:4000";

  const proxy = {
    "/api": {
      target: apiTarget,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ""),
    },
  };

  return {
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    plugins: [react()],
    server: {
      port: 5173,
      host: "127.0.0.1",
      proxy,
    },
    preview: {
      port: 4173,
      host: "127.0.0.1",
      proxy,
    },
  };
});
