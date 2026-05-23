import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
 
/**
 * PRODUCTION-SAFE env resolver for server middleware.
 *
 * REMOVED: `import { loadEnv } from "vite"` — same crash as client.server.ts.
 * Vite's loadEnv reads .env files from disk at build time. It does not exist
 * as a runtime module on Vercel. Using it caused a silent undefined for
 * SUPABASE_ANON_KEY, making every serverFn call throw "Unauthorized" in prod.
 *
 * Fix: read only from process.env (populated by Vercel env var dashboard).
 */
function resolveServerAnonEnv() {
  return {
    url:
      process.env.SUPABASE_URL ??
      process.env.VITE_SUPABASE_URL,
    anonKey:
      process.env.SUPABASE_ANON_KEY ??
      process.env.VITE_SUPABASE_ANON_KEY,
  };
}
 
export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const { url, anonKey } = resolveServerAnonEnv();
 
    if (!url || !anonKey) {
      const missing = [
        ...(!url ? ["SUPABASE_URL"] : []),
        ...(!anonKey ? ["SUPABASE_ANON_KEY"] : []),
      ];
      throw new Error(
        `Missing Supabase env: ${missing.join(", ")} — add them to Vercel Environment Variables.`,
      );
    }
 
    const request = getRequest();
    if (!request?.headers) {
      throw new Error("Unauthorized: No request headers available");
    }
 
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      throw new Error("Unauthorized: No authorization header provided");
    }
 
    const token = authHeader.replace("Bearer ", "").trim();
    if (!token) {
      throw new Error("Unauthorized: No token provided");
    }
 
    const supabase = createClient<Database>(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    });
 
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      throw new Error("Unauthorized: Invalid or expired token");
    }
 
    return next({
      context: {
        supabase,
        userId: userData.user.id,
        claims: { sub: userData.user.id },
      },
    });
  },
);