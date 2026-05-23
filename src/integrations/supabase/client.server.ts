import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
 
/**
 * PRODUCTION-SAFE server env reader.
 *
 * REMOVED: `import { loadEnv } from "vite"` — loadEnv is a Vite build-tool
 * utility that reads .env files from disk. It is NOT available at runtime on
 * Vercel (vite is a devDependency; no .env files are deployed). Calling it
 * on Vercel caused a crash: "Cannot find module 'vite'" or a silent undefined,
 * which made SUPABASE_SERVICE_ROLE_KEY come back undefined and broke /admin.
 *
 * On Vercel, ALL env vars must be configured in the Vercel dashboard and are
 * available via process.env at runtime. That's the only source we need.
 */
function readServerEnv() {
  const url =
    process.env.SUPABASE_URL ??
    process.env.VITE_SUPABASE_URL;
 
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
 
  return { url, serviceRoleKey };
}
 
function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = readServerEnv();
 
  if (!url || !serviceRoleKey) {
    const missing = [
      ...(!url ? ["SUPABASE_URL"] : []),
      ...(!serviceRoleKey ? ["SUPABASE_SERVICE_ROLE_KEY"] : []),
    ];
    throw new Error(
      `Missing Supabase server env: ${missing.join(", ")} — add them to Vercel Environment Variables.`,
    );
  }
 
  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
 
let _supabaseAdmin: ReturnType<typeof createSupabaseAdminClient> | undefined;
 
/** Server-only — bypasses RLS. Never import from client components. */
export const supabaseAdmin = new Proxy({} as ReturnType<typeof createSupabaseAdminClient>, {
  get(_, prop, receiver) {
    if (!_supabaseAdmin) _supabaseAdmin = createSupabaseAdminClient();
    return Reflect.get(_supabaseAdmin, prop, receiver);
  },
});