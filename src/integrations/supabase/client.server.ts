import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { loadEnv } from "vite";

function readServerEnv() {
  const fromProcess = {
    url: process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  if (fromProcess.url && fromProcess.serviceRoleKey) return fromProcess;

  const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
  return {
    url: process.env.SUPABASE_URL ?? env.SUPABASE_URL ?? env.VITE_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = readServerEnv();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing Supabase server env: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (required for /admin).",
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
