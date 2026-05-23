import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "vite";
import type { Database } from "./types";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase-env";

function resolveServerAnonEnv() {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (url && anonKey) return { url, anonKey };

  const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
  return {
    url: url ?? env.SUPABASE_URL ?? env.VITE_SUPABASE_URL,
    anonKey: anonKey ?? env.SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY,
  };
}

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const { url, anonKey } = resolveServerAnonEnv();
    if (!url || !anonKey) {
      throw new Error("Missing Supabase env: SUPABASE_URL and SUPABASE_ANON_KEY");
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
      throw new Error("Unauthorized: Invalid token");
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
