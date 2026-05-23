import { T as TSS_SERVER_FUNCTION, k as createServerFn, A as getRequestIP$1 } from "./server.mjs";
import { r as requireSupabaseAuth, o as objectType, e as enumType, s as stringType, l as literalType } from "./auth-middleware-BzjdEwBE.mjs";
import { c as createClient } from "./index-CJ84ac7P.mjs";
import { loadEnv } from "vite";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";

var createServerRpc = (serverFnMeta, splitImportFn) => {
  const url = "/_serverFn/" + serverFnMeta.id;
  return Object.assign(splitImportFn, {
    url,
    serverFnMeta,
    [TSS_SERVER_FUNCTION]: true
  });
};

function createSupabaseAdminClient() {
  // CORREÇÃO: Força a leitura das variáveis tanto do process.env clássico quanto do injetado pelo Vite
  let SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  let SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
    SUPABASE_URL = SUPABASE_URL || env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    SUPABASE_SERVICE_ROLE_KEY = SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    const missing = [
      ...!SUPABASE_URL ? ["SUPABASE_URL"] : [],
      ...!SUPABASE_SERVICE_ROLE_KEY ? ["SUPABASE_SERVICE_ROLE_KEY"] : []
    ];
    const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Connect Supabase in Lovable Cloud.`;
    console.error(`[Supabase] ${message}`);
    throw new Error(message);
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      storage: void 0,
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

let _supabaseAdmin;
const supabaseAdmin = new Proxy({}, {
  get(_, prop, receiver) {
    if (!_supabaseAdmin) _supabaseAdmin = createSupabaseAdminClient();
    return Reflect.get(_supabaseAdmin, prop, receiver);
  }
});

async function assertAdmin(userId) {
  const { data, error } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error("Erro ao verificar permissões");
  if (!data) {
    await logSecurityEvent({
      userId,
      action: "admin_access_denied",
      details: "Usuário sem papel admin tentou ação administrativa"
    });
    throw new Error("Forbidden: admin role required");
  }
}

async function getAdminEmail(userId) {
  const { data } = await supabaseAdmin.from("profiles").select("email").eq("user_id", userId).maybeSingle();
  return data?.email ?? null;
}

async function logAdminAction(params) {
  const adminEmail = await getAdminEmail(params.adminId);
  await supabaseAdmin.from("admin_logs").insert({
    admin_id: params.adminId,
    admin_email: adminEmail,
    action: params.action,
    target_user_id: params.targetUserId ?? null,
    target_email: params.targetEmail ?? null,
    details: params.details ?? null
  });
}

async function logSecurityEvent(params) {
  let ip = null;
  try {
    ip = getRequestIP$1({ xForwardedFor: true }) ?? null;
  } catch {
    ip = null;
  }
  await supabaseAdmin.from("security_events").insert({
    ip,
    user_id: params.userId ?? null,
    action: params.action,
    details: params.details ?? null
  });
}

async function checkRateLimit(action, maxPerMinute = 10) {
  let ip = null;
  try {
    ip = getRequestIP$1({ xForwardedFor: true }) ?? null;
  } catch {
    ip = null;
  }
  if (!ip) return;
  const since = new Date(Date.now() - 6e4).toISOString();
  const { count } = await supabaseAdmin.from("security_events").select("id", { count: "exact", head: true }).eq("ip", ip).eq("action", action).gte("created_at", since);
  if ((count ?? 0) >= maxPerMinute) {
    await supabaseAdmin.from("security_events").insert({
      ip,
      action: `${action}_rate_limited`,
      details: `Excedeu ${maxPerMinute}/min`
    });
    throw new Error("Too many requests");
  }
  await supabaseAdmin.from("security_events").insert({
    ip,
    action
  });
}

const checkAdmin_createServerFn_handler = createServerRpc({
  id: "0df6a912ffe4ab8c08b2802754fd812aaa5a08909865dc6907d1c19fbab16a80",
  name: "checkAdmin",
  filename: "src/lib/admin.functions.ts"
}, (opts) => checkAdmin.__executeServer(opts));

const checkAdmin = createServerFn({
  method: "GET"
}).middleware([requireSupabaseAuth]).handler(checkAdmin_createServerFn_handler, async ({
  context
}) => {
  await checkRateLimit("check_admin", 10);
  const {
    data
  } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
  const isAdmin = !!data;
  if (!isAdmin) {
    await logSecurityEvent({
      userId: context.userId,
      action: "non_admin_check_attempt"
    });
  }
  return {
    isAdmin
  };
});

const adminGetOverview_createServerFn_handler = createServerRpc({
  id: "3d0bbecfd2f0315d08e77118be7f92a2111b0694e1bf3ad7cb3a12e2ef55bf3c",
  name: "adminGetOverview",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminGetOverview.__executeServer(opts));

const adminGetOverview = createServerFn({
  method: "GET"
}).middleware([requireSupabaseAuth]).handler(adminGetOverview_createServerFn_handler, async ({
  context
}) => {
  await assertAdmin(context.userId);
  const [{
    count: totalUsers
  }, {
    data: plans
  }, {
    count: totalClients
  }, {
    count: totalCharges
  }, {
    count: paidCharges
  }] = await Promise.all([supabaseAdmin.from("profiles").select("id", {
    count: "exact",
    head: true
  }), supabaseAdmin.from("profiles").select("plan"), supabaseAdmin.from("clients").select("id", {
    count: "exact",
    head: true
  }), supabaseAdmin.from("charges").select("id", {
    count: "exact",
    head: true
  }), supabaseAdmin.from("charges").select("id", {
    count: "exact",
    head: true
  }).eq("status", "paid")]);
  const planCounts = {
    starter: 0,
    pro: 0,
    business: 0
  };
  for (const row of plans ?? []) {
    const p = row.plan ?? "starter";
    planCounts[p] = (planCounts[p] ?? 0) + 1;
  }
  return {
    totalUsers: totalUsers ?? 0,
    plans: planCounts,
    totalClients: totalClients ?? 0,
    totalCharges: totalCharges ?? 0,
    paidCharges: paidCharges ?? 0
  };
});

const adminListUsers_createServerFn_handler = createServerRpc({
  id: "35cf6cc28f61c798a570ec39672552de8ed250f60706565e25b34a66f0c5b240",
  name: "adminListUsers",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminListUsers.__executeServer(opts));

const adminListUsers = createServerFn({
  method: "GET"
}).middleware([requireSupabaseAuth]).handler(adminListUsers_createServerFn_handler, async ({
  context
}) => {
  await assertAdmin(context.userId);
  const {
    data: profiles
  } = await supabaseAdmin.from("profiles").select("user_id, display_name, email, plan, onboarded, created_at").order("created_at", {
    ascending: false
  }).limit(500);
  const {
    data: roles
  } = await supabaseAdmin.from("user_roles").select("user_id, role").eq("role", "admin");
  const adminSet = new Set((roles ?? []).map((r) => r.user_id));
  return (profiles ?? []).map((p) => ({
    ...p,
    is_admin: adminSet.has(p.user_id)
  }));
});

const adminUpdatePlan_createServerFn_handler = createServerRpc({
  id: "7844f3dcfdf344ebdf7988cd9a16839388d2e6dc6cd2823d38e3f6173a6ddd66",
  name: "adminUpdatePlan",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminUpdatePlan.__executeServer(opts));

const adminUpdatePlan = createServerFn({
  method: "POST"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  targetUserId: stringType().uuid(),
  plan: enumType(["starter", "pro", "business"])
}).parse(d)).handler(adminUpdatePlan_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  const {
    data: target
  } = await supabaseAdmin.from("profiles").select("email").eq("user_id", data.targetUserId).maybeSingle();
  const {
    error
  } = await supabaseAdmin.from("profiles").update({
    plan: data.plan
  }).eq("user_id", data.targetUserId);
  if (error) throw new Error(error.message);
  await logAdminAction({
    adminId: context.userId,
    action: "update_plan",
    targetUserId: data.targetUserId,
    targetEmail: target?.email ?? null,
    details: {
      newPlan: data.plan
    }
  });
  return {
    ok: true
  };
});

const adminResetOnboarding_createServerFn_handler = createServerRpc({
  id: "83609710f31f70b199c932c737ed001a603ff881a3a0a959e1e729050baafcae",
  name: "adminResetOnboarding",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminResetOnboarding.__executeServer(opts));

const adminResetOnboarding = createServerFn({
  method: "POST"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  targetUserId: stringType().uuid()
}).parse(d)).handler(adminResetOnboarding_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  const {
    data: target
  } = await supabaseAdmin.from("profiles").select("email").eq("user_id", data.targetUserId).maybeSingle();
  const {
    error
  } = await supabaseAdmin.from("profiles").update({
    onboarded: false,
    onboarded_at: null
  }).eq("user_id", data.targetUserId);
  if (error) throw new Error(error.message);
  await logAdminAction({
    adminId: context.userId,
    action: "reset_onboarding",
    targetUserId: data.targetUserId,
    targetEmail: target?.email ?? null
  });
  return {
    ok: true
  };
});

const adminDeleteUser_createServerFn_handler = createServerRpc({
  id: "75454526e81445e210b3752ed6012b474b177f745b67b452ea06088e76834860",
  name: "adminDeleteUser",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminDeleteUser.__executeServer(opts));

const adminDeleteUser = createServerFn({
  method: "POST"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  targetUserId: stringType().uuid(),
  confirm: literalType("EXCLUIR")
}).parse(d)).handler(adminDeleteUser_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  if (data.targetUserId === context.userId) {
    throw new Error("Você não pode excluir a si mesmo");
  }
  const {
    data: target
  } = await supabaseAdmin.from("profiles").select("email").eq("user_id", data.targetUserId).maybeSingle();
  await supabaseAdmin.from("charges").delete().eq("user_id", data.targetUserId);
  await supabaseAdmin.from("clients").delete().eq("user_id", data.targetUserId);
  await supabaseAdmin.from("whatsapp_connections").delete().eq("user_id", data.targetUserId);
  await supabaseAdmin.from("user_roles").delete().eq("user_id", data.targetUserId);
  await supabaseAdmin.from("profiles").delete().eq("user_id", data.targetUserId);
  const {
    error: authErr
  } = await supabaseAdmin.auth.admin.deleteUser(data.targetUserId);
  if (authErr) throw new Error(authErr.message);
  await logAdminAction({
    adminId: context.userId,
    action: "delete_user",
    targetUserId: data.targetUserId,
    targetEmail: target?.email ?? null
  });
  return {
    ok: true
  };
});

const adminSetAdmin_createServerFn_handler = createServerRpc({
  id: "8a0c5fcfdc113e5030a92722f0f3b7e6582bb077a0512f5eee6d4a49c3136d88",
  name: "adminSetAdmin",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminSetAdmin.__executeServer(opts));

const adminSetAdmin = createServerFn({
  method: "POST"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  targetUserId: stringType().uuid()
}).parse(d)).handler(adminSetAdmin_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  const {
    data: target
  } = await supabaseAdmin.from("profiles").select("email").eq("user_id", data.targetUserId).maybeSingle();
  const {
    error
  } = await supabaseAdmin.from("user_roles").upsert({
    user_id: data.targetUserId,
    role: "admin"
  }, {
    onConflict: "user_id,role"
  });
  if (error) throw new Error(error.message);
  await logAdminAction({
    adminId: context.userId,
    action: "set_admin",
    targetUserId: data.targetUserId,
    targetEmail: target?.email ?? null,
    details: {
      alert: "Novo administrador criado"
    }
  });
  return {
    ok: true
  };
});

const adminGetUserData_createServerFn_handler = createServerRpc({
  id: "b3869f57563606411f6ecb6197cef3f9cb9cc7cb7d3e8bddd7f2b85c16f0d564",
  name: "adminGetUserData",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminGetUserData.__executeServer(opts));

const adminGetUserData = createServerFn({
  method: "GET"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  targetUserId: stringType().uuid()
}).parse(d)).handler(adminGetUserData_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  const [{
    data: profile
  }, {
    data: clients
  }, {
    data: charges
  }] = await Promise.all([supabaseAdmin.from("profiles").select("*").eq("user_id", data.targetUserId).maybeSingle(), supabaseAdmin.from("clients").select("*").eq("user_id", data.targetUserId), supabaseAdmin.from("charges").select("*").eq("user_id", data.targetUserId)]);
  await logAdminAction({
    adminId: context.userId,
    action: "simulate_user",
    targetUserId: data.targetUserId,
    targetEmail: profile?.email ?? null
  });
  return {
    profile,
    clients: clients ?? [],
    charges: charges ?? []
  };
});

const adminListLogs_createServerFn_handler = createServerRpc({
  id: "60d836db7707a74d76fb66bddc1ef0fba1ac6658daa4011de465a2a78809bcfb",
  name: "adminListLogs",
  filename: "src/lib/admin.functions.ts"
}, (opts) => adminListLogs.__executeServer(opts));

const adminListLogs = createServerFn({
  method: "GET"
}).middleware([requireSupabaseAuth]).inputValidator((d) => objectType({
  action: stringType().optional(),
  since: stringType().optional()
}).parse(d ?? {})).handler(adminListLogs_createServerFn_handler, async ({
  context,
  data
}) => {
  await assertAdmin(context.userId);
  let q = supabaseAdmin.from("admin_logs").select("*").order("created_at", {
    ascending: false
  }).limit(500);
  if (data.action) q = q.eq("action", data.action);
  if (data.since) q = q.gte("created_at", data.since);
  const {
    data: rows
  } = await q;
  return rows ?? [];
});

export {
  adminDeleteUser_createServerFn_handler,
  adminGetOverview_createServerFn_handler,
  adminGetUserData_createServerFn_handler,
  adminListLogs_createServerFn_handler,
  adminListUsers_createServerFn_handler,
  adminResetOnboarding_createServerFn_handler,
  adminSetAdmin_createServerFn_handler,
  adminUpdatePlan_createServerFn_handler,
  checkAdmin_createServerFn_handler
};