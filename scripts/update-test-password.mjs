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

// Find the user ID of testpro@example.com
const { data: userList, error: listErr } = await supabase.auth.admin.listUsers();
if (listErr) {
  console.error("Error listing users:", listErr);
  process.exit(1);
}

const user = userList.users.find(u => u.email === "testpro@example.com");
if (!user) {
  console.error("User testpro@example.com not found!");
  process.exit(1);
}

console.log("Found user ID:", user.id);

// Update password
const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
  password: "Password123!",
  email_confirm: true // Make sure it's confirmed
});

if (error) {
  console.error("Error updating password:", error);
} else {
  console.log("Successfully updated password for testpro@example.com to Password123!");
}
