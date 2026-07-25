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

async function runProductionTestSuite() {
  console.log("=================================================");
  console.log("🧪 EXECUTING RECEBIFY PAY PRODUCTION TEST SUITE");
  console.log("=================================================\n");

  const results = [];

  // --- Test 1: Plan Gating on Starter Plan ---
  console.log("📌 Test 1: Verifying Plan Gating for Starter Plan...");
  const starterEmail = `test.starter.suite.${Date.now()}@recebifypay.test`;
  const { data: starterAuth } = await supabase.auth.admin.createUser({
    email: starterEmail,
    password: "TestPassword123!",
    email_confirm: true,
  });

  if (starterAuth?.user) {
    const sId = starterAuth.user.id;
    
    // Ensure profile plan is explicitly starter
    await supabase.from("profiles").update({ plan: "starter" }).eq("user_id", sId);

    // First instance (allowed for Starter)
    await supabase.from("whatsapp_instances").insert({
      user_id: sId,
      instance_name: `recebify_${sId.replace(/-/g, "_")}`,
      name: "WhatsApp Principal",
    });

    // Try tag creation (should fail)
    const { error: tagErr } = await supabase.from("tags").insert({ user_id: sId, name: "StarterTag" });
    const tagBlocked = tagErr?.message?.includes("plan_gate") || false;

    // Try recurring creation (should fail)
    const { error: recurErr } = await supabase.from("recurring_templates").insert({ user_id: sId, client_id: "00000000-0000-0000-0000-000000000002", amount: 100, due_day: 10 });
    const recurBlocked = recurErr?.message?.includes("plan_gate") || false;

    // Try extra WhatsApp instance (should fail)
    const { error: waErr } = await supabase.from("whatsapp_instances").insert({ user_id: sId, instance_name: `recebify_extra_${sId.replace(/-/g, "_")}`, name: "Extra WA" });
    const waBlocked = waErr?.message?.includes("plan_gate") || false;

    console.log(`  - Starter Tag creation blocked: ${tagBlocked ? "✅ PASS" : "❌ FAIL"}`);
    console.log(`  - Starter Recurring billing blocked: ${recurBlocked ? "✅ PASS" : "❌ FAIL"}`);
    console.log(`  - Starter Extra WhatsApp blocked: ${waBlocked ? "✅ PASS" : "❌ FAIL"}`);

    results.push({ name: "Starter Plan Gating", pass: tagBlocked && recurBlocked && waBlocked });

    // Cleanup
    await supabase.from("whatsapp_instances").delete().eq("user_id", sId);
    await supabase.from("profiles").delete().eq("user_id", sId);
    await supabase.auth.admin.deleteUser(sId);
  }

  // --- Test 2: Business Plan Permissions & Multi-WhatsApp ---
  console.log("\n📌 Test 2: Verifying Business Plan Permissions & Multi-WhatsApp...");
  const businessEmail = `test.business.suite.${Date.now()}@recebifypay.test`;
  const { data: bizAuth } = await supabase.auth.admin.createUser({
    email: businessEmail,
    password: "TestPassword123!",
    email_confirm: true,
  });

  if (bizAuth?.user) {
    const bId = bizAuth.user.id;
    
    // Update profile plan to business
    await supabase.from("profiles").update({ plan: "business" }).eq("user_id", bId);

    // Create 2 WhatsApp instances for Business user
    const instName1 = `recebify_${bId.replace(/-/g, "_")}_main`;
    const instName2 = `recebify_${bId.replace(/-/g, "_")}_sales`;

    const { error: inst1Err } = await supabase.from("whatsapp_instances").insert({
      user_id: bId,
      instance_name: instName1,
      name: "WhatsApp Principal",
      is_default: true,
    });

    const { error: inst2Err } = await supabase.from("whatsapp_instances").insert({
      user_id: bId,
      instance_name: instName2,
      name: "WhatsApp Vendas",
      is_default: false,
    });

    const multiWaAllowed = !inst1Err && !inst2Err;
    console.log(`  - Business Multi-WhatsApp creation: ${multiWaAllowed ? "✅ PASS" : `❌ FAIL (${inst1Err?.message || inst2Err?.message})`}`);

    // Try recurring template creation for Business user
    const { error: bizRecurErr } = await supabase.from("recurring_templates").insert({
      user_id: bId,
      client_id: "00000000-0000-0000-0000-000000000002",
      amount: 250,
      due_day: 15,
    });

    const bizRecurAllowed = !bizRecurErr || bizRecurErr.message.includes("violates foreign key constraint");
    console.log(`  - Business Recurring template creation: ${bizRecurAllowed ? "✅ PASS" : `❌ FAIL (${bizRecurErr?.message})`}`);

    results.push({ name: "Business Multi-WhatsApp & Recurring", pass: multiWaAllowed && bizRecurAllowed });

    // Cleanup
    await supabase.from("recurring_templates").delete().eq("user_id", bId);
    await supabase.from("whatsapp_instances").delete().eq("user_id", bId);
    await supabase.from("profiles").delete().eq("user_id", bId);
    await supabase.auth.admin.deleteUser(bId);
  }

  console.log("\n=================================================");
  console.log("SUITE EXECUTION SUMMARY:");
  results.forEach(r => {
    console.log(`  - ${r.name}: ${r.pass ? "✅ PASSED" : "❌ FAILED"}`);
  });
  console.log("=================================================");
}

runProductionTestSuite().catch(err => {
  console.error("Test suite error:", err);
  process.exit(1);
});
