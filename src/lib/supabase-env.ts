/**
 * Central Supabase env resolution (browser + server).
 * Supports legacy JWT anon key and newer publishable key names.
 */

function firstDefined(...values: (string | undefined)[]): string | undefined {
  return values.find((v) => typeof v === "string" && v.length > 0);
}

/** Public key for browser / RLS client (never service role). */
export function getSupabaseAnonKey(): string | undefined {
  if (typeof import.meta !== "undefined" && import.meta.env) {
    const v = import.meta.env as Record<string, string | undefined>;
    return firstDefined(
      v.VITE_SUPABASE_ANON_KEY,
      v.VITE_SUPABASE_PUBLISHABLE_KEY,
      v.SUPABASE_ANON_KEY,
      v.SUPABASE_PUBLISHABLE_KEY,
    );
  }
  return firstDefined(
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  );
}

export function getSupabaseUrl(): string | undefined {
  if (typeof import.meta !== "undefined" && import.meta.env) {
    const v = import.meta.env as Record<string, string | undefined>;
    return firstDefined(v.VITE_SUPABASE_URL, v.SUPABASE_URL);
  }
  return firstDefined(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_URL);
}

/** Service role — server only. */
export function getSupabaseServiceRoleKey(): string | undefined {
  return firstDefined(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function assertSupabaseClientEnv(): { url: string; anonKey: string } {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) {
    const missing = [
      ...(!url ? ["VITE_SUPABASE_URL / SUPABASE_URL"] : []),
      ...(!anonKey ? ["VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    throw new Error(`Missing Supabase env: ${missing.join(", ")}`);
  }
  return { url, anonKey };
}

export function assertSupabaseServerEnv(): { url: string; serviceRoleKey: string } {
  const url = getSupabaseUrl();
  const serviceRoleKey = getSupabaseServiceRoleKey();
  if (!url || !serviceRoleKey) {
    const missing = [
      ...(!url ? ["SUPABASE_URL"] : []),
      ...(!serviceRoleKey ? ["SUPABASE_SERVICE_ROLE_KEY"] : []),
    ];
    throw new Error(`Missing Supabase server env: ${missing.join(", ")}`);
  }
  return { url, serviceRoleKey };
}
