import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { assertSupabaseServerEnv } from "@/lib/supabase-env";

function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = assertSupabaseServerEnv();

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
