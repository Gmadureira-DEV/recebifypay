import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

let cachedUserId: string | null = null;
let cachedIsAdmin: boolean | null = null;

/** User id for data queries — respects admin “view as user” simulation. */
export function getEffectiveUserId(authUserId: string | undefined): string | undefined {
  if (!authUserId) return undefined;
  if (typeof window === "undefined") return authUserId;

  // If we haven't verified the role yet or user changed, do not apply simulation
  if (cachedUserId !== authUserId || cachedIsAdmin !== true) {
    return authUserId;
  }

  const simulated = localStorage.getItem("admin_view_user_id");
  return simulated || authUserId;
}

export async function resolveEffectiveUserId(authUserId: string | undefined): Promise<string | undefined> {
  if (!authUserId) {
    cachedUserId = null;
    cachedIsAdmin = null;
    return undefined;
  }
  if (typeof window === "undefined") return authUserId;

  // Return from memory cache if already verified for this user
  if (cachedUserId === authUserId && cachedIsAdmin !== null) {
    if (cachedIsAdmin) {
      const simulated = localStorage.getItem("admin_view_user_id");
      return simulated || authUserId;
    }
    return authUserId;
  }

  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authUserId)
      .eq("role", "admin")
      .maybeSingle();
      
    if (!error && data?.role === "admin") {
      cachedUserId = authUserId;
      cachedIsAdmin = true;
      const simulated = localStorage.getItem("admin_view_user_id");
      return simulated || authUserId;
    }
  } catch (err) {
    console.error("Error validating admin role for user simulation:", err);
  }
  
  // If not admin or error, clean up simulation to prevent leakage
  cachedUserId = authUserId;
  cachedIsAdmin = false;
  localStorage.removeItem("admin_view_user_id");
  localStorage.removeItem("admin_view_user_name");
  return authUserId;
}

export function useEffectiveUserId(authUserId: string | undefined): string | undefined {
  const [userId, setUserId] = useState<string | undefined>(() => getEffectiveUserId(authUserId));

  useEffect(() => {
    if (authUserId) {
      const syncUid = getEffectiveUserId(authUserId);
      setUserId(syncUid);
      resolveEffectiveUserId(authUserId).then((uid) => {
        setUserId(uid);
      });
    } else {
      setUserId(undefined);
    }
  }, [authUserId]);

  return userId;
}
