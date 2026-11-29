import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const nitroPreset = process.env["NODE_ENV"] === "production" || process.argv.includes("build") ? "vercel" : "node-server";

export default defineConfig({
  plugins: [
    tanstackStart({ server: { entry: "./server.ts" } }),
    nitro({ preset: nitroPreset }),
    viteReact(),
    tailwindcss(),
  ],
  resolve: { dedupe: ["react", "react-dom"], tsconfigPaths: true },
  server: { host: "127.0.0.1", strictPort: true },
});
