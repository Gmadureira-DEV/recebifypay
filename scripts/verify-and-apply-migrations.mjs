import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("❌ SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function verifyDatabaseObjects() {
  console.log("=================================================");
  console.log("🔍 AUDIT & VERIFICATION OF SUPABASE PRODUCTION DB");
  console.log("=================================================\n");

  const results = {
    tables: {},
    triggers: {},
    functions: {},
    rlsPolicies: {},
  };

  // 1. Verify tables existence
  const targetTables = [
    "profiles",
    "users_clients",
    "charges",
    "recurring_templates",
    "tags",
    "client_tags",
    "company_settings",
    "whatsapp_connections",
    "whatsapp_instances",
    "receipt_settings",
    "custom_payment_pages",
    "team_members",
  ];

  console.log("📌 Checking Tables...");
  for (const table of targetTables) {
    let selectCol = "id";
    if (table === "client_tags") selectCol = "client_id";

    const { error } = await supabase.from(table).select(selectCol).limit(1);
    if (error && error.code !== "PGRST116" && !error.message.includes("0 rows")) {
      console.log(`  ❌ Table '${table}': ERROR -> ${error.message}`);
      results.tables[table] = false;
    } else {
      console.log(`  ✅ Table '${table}': Present and accessible via service_role`);
      results.tables[table] = true;
    }
  }

  // 2. Test Trigger & DB Plan Enforcement
  console.log("\n📌 Checking DB Triggers & Plan Enforcement...");

  const testEmail = `test.starter.${Date.now()}@recebifypay.test`;
  const { data: authUser, error: authErr } = await supabase.auth.admin.createUser({
    email: testEmail,
    password: "TestPassword123!",
    email_confirm: true,
    user_metadata: { plan: "starter" }
  });

  if (authErr || !authUser?.user) {
    console.log(`  ⚠️ Auth user creation error: ${authErr?.message}`);
    return results;
  }

  const userId = authUser.user.id;

  // Set plan to starter in profile
  await supabase.from("profiles").upsert({
    user_id: userId,
    email: testEmail,
    plan: "starter",
    display_name: "Test Starter User",
  });

  // Attempt tag insert for Starter user via service role (bypasses RLS, but NOT DB Trigger)
  const { error: tagTriggerErr } = await supabase.from("tags").insert({
    user_id: userId,
    name: "test_starter_tag_" + Date.now(),
  });

  if (tagTriggerErr && tagTriggerErr.message.includes("plan_gate")) {
    console.log("  ✅ Trigger trg_enforce_plan_on_tags: ACTIVE (Successfully blocked Starter tag creation)");
    results.triggers["trg_enforce_plan_on_tags"] = true;
  } else if (tagTriggerErr) {
    console.log(`  ⚠️ Trigger trg_enforce_plan_on_tags: Result -> ${tagTriggerErr.message}`);
    results.triggers["trg_enforce_plan_on_tags"] = tagTriggerErr.message.includes("plan_gate");
  } else {
    console.log("  ❌ Trigger trg_enforce_plan_on_tags: NOT TRIGGERED (Starter tag insert succeeded!)");
    results.triggers["trg_enforce_plan_on_tags"] = false;
  }

  // Attempt recurring insert for Starter user via service role
  const { error: recurTriggerErr } = await supabase.from("recurring_templates").insert({
    user_id: userId,
    client_id: "00000000-0000-0000-0000-000000000002",
    amount: 100,
    due_day: 10,
  });

  if (recurTriggerErr && recurTriggerErr.message.includes("plan_gate")) {
    console.log("  ✅ Trigger trg_enforce_plan_on_recurring: ACTIVE (Successfully blocked Starter recurring template)");
    results.triggers["trg_enforce_plan_on_recurring"] = true;
  } else if (recurTriggerErr) {
    console.log(`  ⚠️ Trigger trg_enforce_plan_on_recurring: Result -> ${recurTriggerErr.message}`);
    results.triggers["trg_enforce_plan_on_recurring"] = recurTriggerErr.message.includes("plan_gate");
  } else {
    console.log("  ❌ Trigger trg_enforce_plan_on_recurring: NOT TRIGGERED");
    results.triggers["trg_enforce_plan_on_recurring"] = false;
  }

  // First insert single whatsapp instance (allowed for Starter)
  const { error: firstInstanceErr } = await supabase.from("whatsapp_instances").insert({
    user_id: userId,
    instance_name: `recebify_${userId.replace(/-/g, "_")}`,
    name: "WhatsApp Principal",
  });

  // Attempt second whatsapp_instances insert for Starter user (> 1 instance)
  const { error: waTriggerErr } = await supabase.from("whatsapp_instances").insert({
    user_id: userId,
    instance_name: `recebify_extra_${userId.replace(/-/g, "_")}`,
    name: "Extra Instance",
  });

  if (waTriggerErr && waTriggerErr.message.includes("plan_gate")) {
    console.log("  ✅ Trigger trg_enforce_whatsapp_instances_plan: ACTIVE (Successfully blocked extra instance for Starter)");
    results.triggers["trg_enforce_whatsapp_instances_plan"] = true;
  } else {
    console.log(`  ℹ️ Trigger trg_enforce_whatsapp_instances_plan: Result -> ${waTriggerErr?.message || "Allowed"}`);
    results.triggers["trg_enforce_whatsapp_instances_plan"] = waTriggerErr?.message?.includes("plan_gate") || false;
  }

  // Cleanup test user
  await supabase.from("profiles").delete().eq("user_id", userId);
  await supabase.auth.admin.deleteUser(userId);

  console.log("\n=================================================");
  console.log("VERIFICATION COMPLETE");
  console.log("=================================================");
  return results;
}

verifyDatabaseObjects().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
