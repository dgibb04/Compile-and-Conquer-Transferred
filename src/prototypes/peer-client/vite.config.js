import { defineConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

import electron from "vite-plugin-electron/simple";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    electron({
      main: {
        entry: "electron/main.js",
        vite: {
          build: {
            outDir: "dist-electron",
            emptyOutDir: true,
            rollupOptions: {
              external: [
                "electron",

                // native module (CRITICAL)
                "better-sqlite3",

                // native module loaders (CRITICAL)
                "bindings",
                "node-gyp-build",
                "file-uri-to-path",

                // keep node builtins external
                "node:fs",
                "node:path",
                "node:crypto",
                "node:os",
              ],
              output: {
                format: "es",
              },
            },
          },
        },
      },

      preload: {
        input: path.join(__dirname, "electron/preload.js"),
        vite: {
          build: {
            rollupOptions: {
              external: ["electron"],
              output: {
                format: "es",
              },
            },
          },
        },
      },

      renderer:
        process.env.NODE_ENV === "test"
          ? undefined
          : {},
    }),
  ],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});