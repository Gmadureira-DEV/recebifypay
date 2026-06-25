import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";
import { validateBrazilianPhone, sendWhatsAppMessage } from "../src/lib/server/whatsapp.server.js";

// Load .env
function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const k = t.slice(0, i).trim();
    const v = t.slice(i + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv();

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !service) {
  console.error("FAIL: missing SUPABASE_URL or SERVICE_ROLE_KEY in .env");
  process.exit(1);
}

const supabase = createClient(url, service);

async function runTest() {
  console.log("--- STARTING WHATSAPP INTEGRATION AUDIT & TEST ---");

  // 1. Get a test user from DB
  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("user_id, email")
    .limit(1)
    .maybeSingle();

  if (profileErr || !profile) {
    console.error("FAIL: Could not fetch any user profile from DB to scope test client.", profileErr);
    process.exit(1);
  }

  const userId = profile.user_id;
  console.log(`Using test user_id: ${userId} (${profile.email})`);

  // 2. Validate Brazilian Phone Number
  const testPhone = "5575991490673";
  console.log(`Validating phone number: ${testPhone}`);
  try {
    const validated = validateBrazilianPhone(testPhone);
    console.log(`OK: Phone validated successfully: ${validated}`);
  } catch (err: any) {
    console.error(`FAIL: Phone validation failed: ${err.message}`);
    process.exit(1);
  }

  // 3. Create a test client in users_clients table
  const testClientName = `Test Client - ${Date.now()}`;
  console.log(`Creating test client: "${testClientName}" in users_clients table...`);
  const { data: client, error: clientErr } = await supabase
    .from("users_clients")
    .insert({
      user_id: userId,
      name: testClientName,
      email: "recebifypay.contato@gmail.com",
      phone: testPhone
    })
    .select()
    .maybeSingle();

  if (clientErr || !client) {
    console.error("FAIL: Creating client in users_clients failed:", clientErr);
    process.exit(1);
  }

  console.log(`OK: Client created successfully. ID: ${client.id}`);

  // Create a corresponding charge in the charges table
  console.log(`Creating test charge for client ${client.id}...`);
  const { data: charge, error: chargeErr } = await supabase
    .from("charges")
    .insert({
      user_id: userId,
      client_id: client.id,
      amount: 150.00,
      status: "pending",
      due_date: new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0] // 5 days from now
    })
    .select()
    .maybeSingle();

  if (chargeErr || !charge) {
    console.error("FAIL: Creating charge failed:", chargeErr);
    // Cleanup client first
    await supabase.from("users_clients").delete().eq("id", client.id);
    process.exit(1);
  }

  console.log(`OK: Charge created successfully. ID: ${charge.id}`);

  // 4. Send WhatsApp message
  const testMessage = "Olá! Esta é uma mensagem de teste enviada pelo RecebifyPay.";
  console.log(`Sending WhatsApp message to ${testPhone}...`);
  
  const result = await sendWhatsAppMessage(userId, testPhone, testMessage, client.id);

  if (result.success) {
    console.log(`OK: WhatsApp sent successfully! MessageID: ${result.messageId}`);
  } else {
    console.warn(`FAIL: WhatsApp sending failed: ${result.error}`);
  }

  // 5. Query and verify whatsapp_message_logs
  console.log("Verifying logs in whatsapp_message_logs...");
  const { data: logs, error: logErr } = await supabase
    .from("whatsapp_message_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("client_id", client.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (logErr || !logs || logs.length === 0) {
    console.error("FAIL: Could not retrieve log from whatsapp_message_logs", logErr);
  } else {
    const log = logs[0];
    console.log("OK: Found log in whatsapp_message_logs:", {
      id: log.id,
      phone: log.phone,
      status: log.status,
      error_message: log.error_message,
      message_id: log.message_id,
      created_at: log.created_at
    });
  }

  // 6. Cleanup test client and charge
  console.log(`Cleaning up test charge with ID ${charge.id}...`);
  await supabase.from("charges").delete().eq("id", charge.id);

  console.log(`Cleaning up test client with ID ${client.id}...`);
  const { error: deleteErr } = await supabase
    .from("users_clients")
    .delete()
    .eq("id", client.id);

  if (deleteErr) {
    console.warn("Cleanup warning: Failed to delete test client:", deleteErr);
  } else {
    console.log("OK: Test client cleaned up.");
  }

  console.log("--- WHATSAPP INTEGRATION AUDIT & TEST COMPLETED ---");
}

runTest().catch((err) => {
  console.error("Unhandled test script exception:", err);
  process.exit(1);
});
