// vite.config.ts
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
var vite_config_default = defineConfig({
  plugins: [
    tailwindcss(),
    tanstackStart({
      srcDirectory: "src"
    }),
    viteReact(),
    tsconfigPaths(),
    nitro({
      preset: "vercel"
    })
  ]
});
export {
  vite_config_default as default
};
