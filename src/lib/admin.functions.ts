import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  assertAdmin,
  logAdminAction,
  logSecurityEvent,
  checkRateLimit,
} from "./admin.server";

// 1. Check admin (with rate-limit + security logging)
export const checkAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    await checkRateLimit("check_admin", 10);
    
    const { data, error } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    const isAdmin = !!data;
    if (!isAdmin) {
      await logSecurityEvent({
        userId,
        action: "non_admin_check_attempt",
      });
    }

    return { isAdmin };
  });

// 2. Overview stats
export const adminGetOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const [{ count: totalUsers }, { data: plans }, { count: totalClients }, { count: totalCharges }, { count: paidCharges }] =
      await Promise.all([
        supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
        supabaseAdmin.from("profiles").select("plan"),
        supabaseAdmin.from("users_clients").select("id", { count: "exact", head: true }),
        supabaseAdmin.from("charges").select("id", { count: "exact", head: true }),
        supabaseAdmin.from("charges").select("id", { count: "exact", head: true }).eq("status", "paid"),
      ]);
    const planCounts = { starter: 0, pro: 0, business: 0 } as Record<string, number>;
    for (const row of plans ?? []) {
      const p = (row as { plan: string }).plan ?? "starter";
      planCounts[p] = (planCounts[p] ?? 0) + 1;
    }
    return {
      totalUsers: totalUsers ?? 0,
      plans: planCounts,
      totalClients: totalClients ?? 0,
      totalCharges: totalCharges ?? 0,
      paidCharges: paidCharges ?? 0,
    };
  });

// 3. List users
export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("user_id, display_name, email, plan, onboarded, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, role")
      .eq("role", "admin");
    const adminSet = new Set((roles ?? []).map((r) => r.user_id));
    return (profiles ?? []).map((p) => ({
      ...p,
      is_admin: adminSet.has(p.user_id),
    }));
  });

// 4. Update plan
export const adminUpdatePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      targetUserId: z.string().uuid(),
      plan: z.enum(["starter", "pro", "business"]),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { data: target } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", data.targetUserId)
      .maybeSingle();
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ 
        plan: data.plan,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", data.targetUserId);
    if (error) throw new Error(error.message);
    await logAdminAction({
      adminId: context.userId,
      action: "update_plan",
      targetUserId: data.targetUserId,
      targetEmail: target?.email ?? null,
      details: { newPlan: data.plan },
    });
    return { ok: true };
  });

// 5. Reset onboarding
export const adminResetOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ targetUserId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { data: target } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", data.targetUserId)
      .maybeSingle();
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ onboarded: false, onboarded_at: null })
      .eq("user_id", data.targetUserId);
    if (error) throw new Error(error.message);
    await logAdminAction({
      adminId: context.userId,
      action: "reset_onboarding",
      targetUserId: data.targetUserId,
      targetEmail: target?.email ?? null,
    });
    return { ok: true };
  });

// 6. Delete user
export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      targetUserId: z.string().uuid(),
      confirm: z.literal("EXCLUIR"),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    if (data.targetUserId === context.userId) {
      throw new Error("Você não pode excluir a si mesmo");
    }
    const { data: target } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", data.targetUserId)
      .maybeSingle();
    await supabaseAdmin.from("charges").delete().eq("user_id", data.targetUserId);
    await supabaseAdmin.from("users_clients").delete().eq("user_id", data.targetUserId);
    await supabaseAdmin.from("whatsapp_connections").delete().eq("user_id", data.targetUserId);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.targetUserId);
    await supabaseAdmin.from("profiles").delete().eq("user_id", data.targetUserId);
    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(data.targetUserId);
    if (authErr) throw new Error(authErr.message);
    await logAdminAction({
      adminId: context.userId,
      action: "delete_user",
      targetUserId: data.targetUserId,
      targetEmail: target?.email ?? null,
    });
    return { ok: true };
  });

// 7. Set admin
export const adminSetAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ targetUserId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { data: target } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", data.targetUserId)
      .maybeSingle();
    const { error } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: data.targetUserId, role: "admin" }, { onConflict: "user_id,role" });
    if (error) throw new Error(error.message);
    await logAdminAction({
      adminId: context.userId,
      action: "set_admin",
      targetUserId: data.targetUserId,
      targetEmail: target?.email ?? null,
      details: { alert: "Novo administrador criado" },
    });
    return { ok: true };
  });

// 8. Get user data (for simulation)
export const adminGetUserData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ targetUserId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const [{ data: profile }, { data: clients }, { data: charges }] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").eq("user_id", data.targetUserId).maybeSingle(),
      supabaseAdmin.from("users_clients").select("*").eq("user_id", data.targetUserId),
      supabaseAdmin.from("charges").select("*").eq("user_id", data.targetUserId),
    ]);
    await logAdminAction({
      adminId: context.userId,
      action: "simulate_user",
      targetUserId: data.targetUserId,
      targetEmail: profile?.email ?? null,
    });
    return { profile, clients: clients ?? [], charges: charges ?? [] };
  });

// 9. List logs
export const adminListLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      action: z.string().optional(),
      since: z.string().optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    let q = supabaseAdmin.from("admin_logs").select("*").order("created_at", { ascending: false }).limit(500);
    if (data.action) q = q.eq("action", data.action);
    if (data.since) q = q.gte("created_at", data.since);
    const { data: rows } = await q;
    return rows ?? [];
  });
