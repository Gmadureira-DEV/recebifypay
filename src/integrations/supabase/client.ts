import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { assertSupabaseClientEnv } from "@/lib/supabase-env";

let supabaseInstance: ReturnType<typeof createClient<Database>> | undefined;

function getSupabaseClient() {
  if (!supabaseInstance) {
    const { url, anonKey } = assertSupabaseClientEnv();
    supabaseInstance = createClient<Database>(url, anonKey, {
      auth: {
        storage: typeof window !== "undefined" ? localStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseInstance;
}

// On the browser, instantiate directly to avoid any Proxy binding traps.
// On the server, use a safe Proxy that binds methods to the original instance.
export const supabase = typeof window !== "undefined"
  ? getSupabaseClient()
  : new Proxy({} as ReturnType<typeof createClient<Database>>, {
      get(_, prop) {
        const client = getSupabaseClient();
        const value = Reflect.get(client, prop);
        if (typeof value === "function") {
          return value.bind(client);
        }
        return value;
      },
    });
