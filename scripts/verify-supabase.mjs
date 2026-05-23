/**
 * Quick Supabase connectivity check (run: node scripts/verify-supabase.mjs)
 * Loads .env from project root via dotenv if available.
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

function loadEnv() {
  const path = resolve(process.cwd(), ".env");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    const v = t.slice(i + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv();

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const anon =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anon || !service) {
  console.error("FAIL: missing SUPABASE_URL, anon key, or SERVICE_ROLE_KEY in .env");
  process.exit(1);
}

const tables = [
  "profiles",
  "clients",
  "charges",
  "user_roles",
  "admin_logs",
  "whatsapp_connections",
];

let ok = true;
for (const table of tables) {
  const r = await fetch(`${url}/rest/v1/${table}?select=*&limit=0`, {
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`,
      Prefer: "count=exact",
    },
  });
  const range = r.headers.get("content-range");
  if (!r.ok) {
    console.error(`FAIL ${table}:`, r.status, await r.text());
    ok = false;
  } else {
    console.log(`OK ${table}`, range ?? r.status);
  }
}

const anonRes = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
  headers: { apikey: anon, Authorization: `Bearer ${anon}` },
});
console.log(anonRes.ok ? "OK anon REST" : `FAIL anon REST ${anonRes.status}`);

const rolesRes = await fetch(
  `${url}/rest/v1/user_roles?select=role&role=eq.admin&limit=5`,
  { headers: { apikey: service, Authorization: `Bearer ${service}` } },
);
const roles = await rolesRes.json();
console.log("Admin roles:", Array.isArray(roles) ? roles.length : roles);

process.exit(ok && anonRes.ok ? 0 : 1);
