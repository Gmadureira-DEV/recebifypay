import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function setup() {
  const email = "prod.test@recebifypay.site";
  const password = "TestPassword123!";

  console.log(`Setting up test user: ${email}...`);

  // 1. Get or create auth user
  const { data: usersData, error: listErr } = await supabase.auth.admin.listUsers();
  let user = usersData?.users?.find(u => u.email === email);

  if (!user) {
    console.log("Creating new auth user...");
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "Usuario Producao Teste" }
    });
    if (createErr) throw createErr;
    user = created.user;
  } else {
    console.log("Updating existing user password...");
    await supabase.auth.admin.updateUserById(user.id, { password, email_confirm: true });
  }

  console.log(`User ID: ${user.id}`);

  // 2. Ensure profile exists and is onboarded
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingProfile) {
    await supabase
      .from("profiles")
      .update({
        display_name: "Usuario Producao Teste",
        email: email,
        plan: "pro",
        onboarded: true,
        onboarded_at: new Date().toISOString(),
        business_name: "Empresa Teste Prod",
        company_name: "Empresa Teste Prod",
        phone: "(11) 99999-9999",
        pix_key_type: "cpf",
        pix_key_value: "123.456.789-00",
        pix_key: "123.456.789-00",
        whatsapp_connected: true
      })
      .eq("user_id", user.id);
  } else {
    await supabase
      .from("profiles")
      .insert({
        user_id: user.id,
        display_name: "Usuario Producao Teste",
        email: email,
        plan: "pro",
        onboarded: true,
        onboarded_at: new Date().toISOString(),
        business_name: "Empresa Teste Prod",
        company_name: "Empresa Teste Prod",
        phone: "(11) 99999-9999",
        pix_key_type: "cpf",
        pix_key_value: "123.456.789-00",
        pix_key: "123.456.789-00",
        whatsapp_connected: true
      });
  }

  // 3. Ensure test client exists
  let clientId;
  const { data: existingClient } = await supabase
    .from("users_clients")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingClient) {
    clientId = existingClient.id;
  } else {
    const { data: newClient } = await supabase
      .from("users_clients")
      .insert({
        user_id: user.id,
        name: "Cliente Exemplo Prod",
        phone: "5511988888888",
        email: "cliente.prod@exemplo.com"
      })
      .select("id")
      .single();
    clientId = newClient?.id;
  }

  // 4. Ensure test charges exist
  const { data: existingCharges } = await supabase
    .from("charges")
    .select("id")
    .eq("user_id", user.id);

  if (!existingCharges || existingCharges.length === 0) {
    await supabase.from("charges").insert([
      {
        user_id: user.id,
        client_id: clientId,
        amount: 150.00,
        status: "paid",
        due_date: new Date().toISOString().split("T")[0],
        paid_at: new Date().toISOString()
      },
      {
        user_id: user.id,
        client_id: clientId,
        amount: 300.00,
        status: "pending",
        due_date: new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0]
      }
    ]);
  }

  // 5. Ensure company_settings exists
  const { data: existingSettings } = await supabase
    .from("company_settings")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existingSettings) {
    await supabase.from("company_settings").insert({
      user_id: user.id,
      company_name: "Empresa Teste Prod",
      pix_receiver_name: "Usuario Producao Teste",
      pix_key_type: "cpf",
      pix_key: "123.456.789-00"
    });
  }

  console.log("Test user setup successfully!");
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
}

setup().catch(err => {
  console.error("Setup error:", err);
  process.exit(1);
});
