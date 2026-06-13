import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";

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
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !service) {
  console.error("FAIL: missing env vars");
  process.exit(1);
}

const supabase = createClient(url, service, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const { data, error } = await supabase.rpc("inspect_table_columns", { table_name: "profiles" });

if (error) {
  // If inspect rpc is not defined, query information_schema via standard REST query or direct select
  console.log("RPC inspect_table_columns failed, attempting REST select count on columns...");
  
  // Let's do a direct REST query on information_schema if possible, or select * limit 1 and print keys
  const res = await fetch(`${url}/rest/v1/profiles?select=*&limit=1`, {
    headers: {
      apikey: service,
      Authorization: `Bearer ${service}`
    }
  });
  
  if (res.ok) {
    const rows = await res.json();
    if (rows.length > 0) {
      console.log("PROFILES ROW KEYS:", Object.keys(rows[0]));
    } else {
      console.log("PROFILES table is empty.");
    }
  } else {
    console.error("Failed to query profiles:", await res.text());
  }
} else {
  console.log("TABLE COLUMNS:", data);
}
