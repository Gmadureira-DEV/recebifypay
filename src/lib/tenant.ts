import { supabase } from "@/integrations/supabase/client";

/** 
 * User id for data queries — respects admin “view as user” simulation.
 * Pure, deterministic, single source of truth without asynchronous state flips.
 */
export function getEffectiveUserId(authUserId: string | undefined): string | undefined {
  if (!authUserId) return undefined;
  if (typeof window === "undefined") return authUserId;

  const simulated = localStorage.getItem("admin_view_user_id");
  return simulated || authUserId;
}

export async function resolveEffectiveUserId(authUserId: string | undefined): Promise<string | undefined> {
  return getEffectiveUserId(authUserId);
}

export function useEffectiveUserId(authUserId: string | undefined): string | undefined {
  return getEffectiveUserId(authUserId);
}
