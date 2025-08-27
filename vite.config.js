import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "mini",
  },
  resolve: {
    alias: {
      mini: "/src/core",
      "mini/jsx-runtime": "/src/core/jsx-runtime.ts",
      "mini/jsx-dev-runtime": "/src/core/jsx-dev-runtime.ts",
    },
  },
});
