// vite.config.ts
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { defineConfig, loadEnv } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import { nitro } from 'nitro/vite'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  // Only VITE_* is exposed to the browser bundle
  envPrefix: ["VITE_"],
  server: {
    port: 3000,
    watch: {
      ignored: ['**/.output/**'],
    },
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      srcDirectory: 'src',
    }),
    viteReact(),
    tsconfigPaths(),
    // Nitro dev worker fails on Windows (IPC/socket). Use only at build for Vercel.
    ...(command === 'build' ? [nitro({ preset: 'vercel' } as any)] : []),
  ],
};
})