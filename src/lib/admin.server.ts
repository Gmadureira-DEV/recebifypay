import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

export async function assertAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error("Erro ao verificar permissões");
  if (!data) {
    await logSecurityEvent({
      userId,
      action: "admin_access_denied",
      details: "Usuário sem papel admin tentou ação administrativa",
    });
    throw new Error("Forbidden: admin role required");
  }
}

export async function getAdminEmail(userId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("email")
    .eq("user_id", userId)
    .maybeSingle();
  return data?.email ?? null;
}

export async function logAdminAction(params: {
  adminId: string;
  action: string;
  targetUserId?: string | null;
  targetEmail?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    const adminEmail = await getAdminEmail(params.adminId);
    await supabaseAdmin.from("admin_logs").insert({
      admin_id: params.adminId,
      admin_email: adminEmail,
      action: params.action,
      target_user_id: params.targetUserId ?? null,
      target_email: params.targetEmail ?? null,
      details: (params.details ?? null) as never,
    });
  } catch (error) {
    console.error("Non-blocking logAdminAction error swallowed:", error);
  }
}

export async function logSecurityEvent(params: {
  userId?: string | null;
  action: string;
  details?: string;
}) {
  try {
    let ip: string | null = null;
    try {
      ip = getRequestIP({ xForwardedFor: true }) ?? null;
    } catch {
      ip = null;
    }
    await supabaseAdmin.from("security_events").insert({
      ip,
      user_id: params.userId ?? null,
      action: params.action,
      details: params.details ?? null,
    });
  } catch (error) {
    console.error("Non-blocking logSecurityEvent error swallowed:", error);
  }
}

// Database-backed rate limiter using security_events
export async function checkRateLimit(action: string, maxPerMinute = 10) {
  let ip: string | null = null;
  try {
    ip = getRequestIP({ xForwardedFor: true }) ?? null;
  } catch {
    ip = null;
  }
  if (!ip) return;
  const since = new Date(Date.now() - 60_000).toISOString();
  
  let count = 0;
  try {
    const { count: dbCount } = await supabaseAdmin
      .from("security_events")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .eq("action", action)
      .gte("created_at", since);
    count = dbCount ?? 0;
  } catch (err) {
    console.error("Non-blocking checkRateLimit count query error swallowed:", err);
  }

  if (count >= maxPerMinute) {
    try {
      await supabaseAdmin.from("security_events").insert({
        ip,
        user_id: null,
        action: `${action}_rate_limited`,
        details: `Excedeu ${maxPerMinute}/min`,
      });
    } catch (e) {
      console.error("Non-blocking checkRateLimit rate-limit log error swallowed:", e);
    }
    throw new Error("Too many requests");
  }

  try {
    await supabaseAdmin.from("security_events").insert({
      ip,
      user_id: null,
      action,
    });
  } catch (e) {
    console.error("Non-blocking checkRateLimit standard log error swallowed:", e);
  }
}
