// vite.config.ts
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { defineConfig, loadEnv } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import { nitro } from 'nitro/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  envPrefix: ['VITE_', 'SUPABASE_'],
  // SSR/serverFn only — never define SERVICE_ROLE here (client bundle safety)
  define: {
    "process.env.SUPABASE_URL": JSON.stringify(env.SUPABASE_URL ?? env.VITE_SUPABASE_URL),
    "process.env.SUPABASE_ANON_KEY": JSON.stringify(
      env.SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY,
    ),
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      srcDirectory: 'src',
    }),
    viteReact(),
    tsconfigPaths(),
    nitro({
      preset: 'vercel',
    }),
  ],
};
})