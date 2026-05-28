/**
 * Validates Supabase auth + schema assumptions.
 * Run: node scripts/test-auth-flow.mjs
 */
import { readFileSync, existsSync } from "fs";
import { createClient } from "@supabase/supabase-js";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, "../.env");

function loadEnv() {
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    if (!process.env[t.slice(0, i).trim()]) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
}

loadEnv();

const url = process.env.SUPABASE_URL;
const anon = process.env.SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anon || !service) {
  console.error("FAIL: missing SUPABASE_* in .env");
  process.exit(1);
}

const admin = createClient(url, service);
const pub = createClient(url, anon);

let ok = true;
const assert = (label, cond) => {
  console.log(cond ? `OK ${label}` : `FAIL ${label}`);
  if (!cond) ok = false;
};

const tables = ["profiles", "clients", "charges", "user_roles"];
for (const t of tables) {
  const r = await fetch(`${url}/rest/v1/${t}?select=*&limit=0`, {
    headers: { apikey: service, Authorization: `Bearer ${service}`, Prefer: "count=exact" },
  });
  assert(`table ${t}`, r.ok);
}

const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
assert("at least one admin role", (admins?.length ?? 0) > 0);

const { data: userList } = await admin.auth.admin.listUsers({ perPage: 20 });
const unconfirmed = userList.users.filter((u) => !u.email_confirmed_at);
console.log(`Users: ${userList.users.length}, unconfirmed: ${unconfirmed.length}`);
if (unconfirmed.length) {
  console.log(
    "  → Login fails until email confirmed:",
    unconfirmed.map((u) => u.email).join(", "),
  );
  console.log("  → Disable 'Confirm email' in Supabase Auth OR confirm users in dashboard.");
}

const testEmail = `flow-${Date.now()}@mailinator.com`;
const pwd = "FlowTest123!";
const signUp = await pub.auth.signUp({
  email: testEmail,
  password: pwd,
  options: { data: { display_name: "Flow Test", plan: "starter" } },
});

if (signUp.error?.message?.includes("rate limit")) {
  console.log("SKIP signup test (rate limit)");
} else {
  assert("signup creates user", !!signUp.data.user);
  assert("signup session (instant login)", !!signUp.data.session);

  if (signUp.data.user) {
    const { data: prof } = await admin
      .from("profiles")
      .select("user_id, display_name, plan")
      .eq("user_id", signUp.data.user.id)
      .maybeSingle();
    assert("profile row from trigger", !!prof);
    assert("profile has display_name", !!prof?.display_name);

    const { count: clients } = await admin
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("user_id", signUp.data.user.id);
    assert("new user has 0 clients", clients === 0);

    await admin.auth.admin.deleteUser(signUp.data.user.id);
  }
}

process.exit(ok ? 0 : 1);
