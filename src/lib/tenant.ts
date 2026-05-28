import { supabase } from "@/integrations/supabase/client";

/** User id for data queries — respects admin “view as user” simulation. */
export function getEffectiveUserId(authUserId: string | undefined): string | undefined {
  if (!authUserId) return undefined;
  if (typeof window === "undefined") return authUserId;
  const simulated = localStorage.getItem("admin_view_user_id");
  return simulated || authUserId;
}

export async function resolveEffectiveUserId(authUserId: string | undefined): Promise<string | undefined> {
  if (!authUserId) return undefined;
  if (typeof window === "undefined") return authUserId;
  
  const simulated = localStorage.getItem("admin_view_user_id");
  if (!simulated) return authUserId;
  
  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authUserId)
      .eq("role", "admin")
      .maybeSingle();
      
    if (!error && data?.role === "admin") {
      return simulated;
    }
  } catch (err) {
    console.error("Error validating admin role for user simulation:", err);
  }
  
  // If not admin or error, clean up simulation to prevent leakage
  localStorage.removeItem("admin_view_user_id");
  localStorage.removeItem("admin_view_user_name");
  return authUserId;
}
