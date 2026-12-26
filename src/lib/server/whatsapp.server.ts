import { ensurePixForCharge } from "./mercadopago.server";
import { withPixCode } from "./mercadopago-core";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "@/lib/gating.server";


// Normalizes & validates Brazilian numbers (55 + DDD + number)
export function validateBrazilianPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  let formatted = cleaned;

  if (cleaned.length === 10 || cleaned.length === 11) {
    formatted = "55" + cleaned;
  }

  if (formatted.length < 12 || formatted.length > 13) {
    throw new Error("Telefone inválido. O formato deve conter o DDD (ex: 11999998888).");
  }

  if (!formatted.startsWith("55")) {
    throw new Error("Apenas números de telefone brasileiros (DDI 55) são aceitos.");
  }

  const ddd = parseInt(formatted.substring(2, 4), 10);
  if (ddd < 11 || ddd > 99) {
    throw new Error("DDD informado inválido.");
  }

  return formatted;
}

export function formatBillingMessage(
  template: string,
  clientName: string,
  companyName: string,
  amount: number,
  dueDate: string,
  pixCopyPaste?: string | null,
  pixKey?: string | null,
  pixReceiverName?: string | null
): string {
  const valorStr = Number(amount).toFixed(2).replace(".", ",");

  let vencimentoStr = dueDate;
  if (dueDate) {
    const parts = dueDate.split("-");
    if (parts.length === 3) {
      vencimentoStr = `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }

  let pixInfo = "";
  if (pixCopyPaste) {
    pixInfo = `Pix Copia e Cola:\n${pixCopyPaste}`;
  } else if (pixKey) {
    if (pixReceiverName) {
      pixInfo = `Chave Pix para pagamento: ${pixKey}\nFavorecido: ${pixReceiverName}`;
    } else {
      pixInfo = `Chave Pix para pagamento: ${pixKey}`;
    }
  }

  const baseTemplate = template || `Olá {{nome_cliente}}.\n\nAqui é {{company_name}}.\n\nIdentificamos uma cobrança pendente no valor de R$ {{valor}} com vencimento em {{vencimento}}.\n\nChave Pix para pagamento: {{pix_key}}\nFavorecido: {{pix_receiver_name}}\n\nCaso já tenha efetuado o pagamento, desconsidere esta mensagem.\n\nAtenciosamente,\n{{company_name}}`;

  let result = baseTemplate;

  // Replace double braces
  result = result
    .replace(/{{nome_cliente}}/g, clientName)
    .replace(/{{cliente_nome}}/g, clientName)
    .replace(/{{company_name}}/g, companyName)
    .replace(/{{nome_empresa}}/g, companyName)
    .replace(/{{valor}}/g, valorStr)
    .replace(/{{vencimento}}/g, vencimentoStr)
    .replace(/{{pix_key}}/g, pixKey || "")
    .replace(/{{pix_receiver_name}}/g, pixReceiverName || "")
    .replace(/{{pix_information}}/g, pixInfo);

  // Replace single braces (for backward compatibility)
  result = result
    .replace(/{nome_cliente}/g, clientName)
    .replace(/{cliente_nome}/g, clientName)
    .replace(/{company_name}/g, companyName)
    .replace(/{nome_empresa}/g, companyName)
    .replace(/{valor}/g, valorStr)
    .replace(/{vencimento}/g, vencimentoStr)
    .replace(/{pix_key}/g, pixKey || "")
    .replace(/{pix_receiver_name}/g, pixReceiverName || "")
    .replace(/{pix_information}/g, pixInfo);

  return result;
}

export async function sendWhatsAppMessage(
  userId: string,
  rawPhone: string,
  message: string,
  clientId?: string,
  chargeId?: string,
  instanceId?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  let validatedPhone: string;
  try {
    validatedPhone = validateBrazilianPhone(rawPhone);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  let finalMessage = message;
  let finalClientId = clientId;

  // Verify clientId ownership to prevent cross-tenant message mapping
  if (clientId) {
    const { data: clientCheck } = await supabaseAdmin
      .from("users_clients")
      .select("id")
      .eq("id", clientId)
      .eq("user_id", userId)
      .maybeSingle();
    
    if (!clientCheck) {
      finalClientId = undefined;
    }
  }

  // Pix automático: se a empresa conectou o Mercado Pago, garante um código válido.
  let pixError: string | null = null;
  if (chargeId) {
    try {
      await ensurePixForCharge(chargeId, userId);
    } catch (err: any) {
      pixError = err.message;
    }
  }
  if (pixError) {
    return { success: false, error: `Não foi possível gerar o Pix: ${pixError}` };
  }

  // --- 1. Load Dynamic Template & Variables if chargeId is provided ---
  if (chargeId) {
    try {
      // Fetch charge and client details
      const { data: charge, error: chargeErr } = await supabaseAdmin
        .from("charges")
        .select("amount, due_date, pix_copy_paste, client_id, whatsapp_instance_id, users_clients:client_id(name)")
        .eq("id", chargeId)
        .eq("user_id", userId)
        .maybeSingle();

      if (chargeErr || !charge) {
        return { success: false, error: "Cobrança não encontrada." };
      }

      if (charge.client_id) {
        finalClientId = charge.client_id;
      }

      const clientName = (charge.users_clients as any)?.name || "Cliente";

      // Fetch user's company settings
      const { data: companySettings } = await supabaseAdmin
        .from("company_settings")
        .select("company_name, pix_key, pix_receiver_name")
        .eq("user_id", userId)
        .maybeSingle();

      // Fetch user's corporate profile details (as fallback/template source)
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("company_name, business_name, pix_key, pix_key_value, default_message_template")
        .eq("user_id", userId)
        .maybeSingle();

      const companyName = companySettings?.company_name || profile?.company_name || profile?.business_name || "Nossa Empresa";
      const pixKey = companySettings?.pix_key || profile?.pix_key || profile?.pix_key_value || "";
      const pixReceiverName = companySettings?.pix_receiver_name || "";
      const template = profile?.default_message_template || "";

      // Compile message using helper
      finalMessage = withPixCode(formatBillingMessage(
        template,
        clientName,
        companyName,
        charge.amount,
        charge.due_date || "",
        charge.pix_copy_paste,
        pixKey,
        pixReceiverName
      ), charge.pix_copy_paste);
    } catch (err: any) {
      console.error("Failed to compile billing message template:", err);
      return { success: false, error: "Erro ao gerar a mensagem de cobrança." };
    }
  }

  // --- 2. Rate Limit Checks ---

  // Check duplicate message to the same phone in the last 10 seconds
  const { data: recentDup } = await supabaseAdmin
    .from("whatsapp_message_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("phone", validatedPhone)
    .gt("created_at", new Date(Date.now() - 10000).toISOString())
    .limit(1);

  if (recentDup && recentDup.length > 0) {
    await logMessage(userId, validatedPhone, finalMessage, "rate_limited", "Duplicate message within 10 seconds", finalClientId);
    return { success: false, error: "Limite de envio: mensagem duplicada nos últimos 10 segundos." };
  }

  // Check burst rate limit per user (max 30 messages in the last 60 seconds)
  const { count } = await supabaseAdmin
    .from("whatsapp_message_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gt("created_at", new Date(Date.now() - 60000).toISOString());

  const MAX_MESSAGES_PER_MINUTE = 30;
  if (count !== null && count >= MAX_MESSAGES_PER_MINUTE) {
    await logMessage(userId, validatedPhone, finalMessage, "rate_limited", "Burst limit exceeded (30 msgs/min)", finalClientId);
    return { success: false, error: "Limite de taxa atingido. Máximo de 30 mensagens por minuto." };
  }

  // --- 3. Enforce Connection Check & Load Evolution API ---
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;

  if (!apiUrl || !apiKey) {
    const errorMsg = "Serviço de WhatsApp não configurado no servidor.";
    console.error("Evolution API Missing Env Variables:", { apiUrl, hasKey: !!apiKey });
    await logMessage(userId, validatedPhone, finalMessage, "failed", errorMsg, finalClientId);
    return { success: false, error: errorMsg };
  }

  // Enforce individual instance name based on userId (no fallback to default recebify number)
  const instance = `recebify_${userId.replace(/-/g, "_")}`;

  try {
    const { data: conn } = await supabaseAdmin
      .from("whatsapp_connections")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();

    if (!conn || conn.status !== "connected") {
      const errorMsg = "WhatsApp não conectado. Por favor, conecte seu WhatsApp nas Configurações antes de enviar cobranças.";
      await logMessage(userId, validatedPhone, finalMessage, "failed", errorMsg, finalClientId);
      return { success: false, error: errorMsg };
    }
  } catch (err: any) {
    console.error("Failed to check WhatsApp connection status:", err);
    await logMessage(userId, validatedPhone, finalMessage, "failed", "Erro ao verificar status do WhatsApp", finalClientId);
    return { success: false, error: "Erro de rede ao validar conexão do WhatsApp." };
  }

  // --- 4. Call API ---
  try {
    const response = await fetch(`${apiUrl}/message/sendText/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey
      },
      body: JSON.stringify({
        number: validatedPhone,
        text: finalMessage
      })
    });

    if (!response.ok) {
      const responseText = await response.text();
      const errorDetail = `Status ${response.status}: ${responseText}`;
      await logMessage(userId, validatedPhone, finalMessage, "failed", errorDetail, finalClientId);
      return { success: false, error: `Falha no envio da Evolution API (${response.status})` };
    }

    const data = await response.json();
    const messageId = data?.key?.id || data?.messageId;

    await logMessage(userId, validatedPhone, finalMessage, "sent", undefined, finalClientId, messageId);
    return { success: true, messageId };
  } catch (err: any) {
    console.error("Evolution API Exception:", err);
    await logMessage(userId, validatedPhone, finalMessage, "failed", err.message || "Unknown error", finalClientId);
    return { success: false, error: "Erro de rede ao conectar à API de WhatsApp." };
  }
}

export async function sendWhatsAppReceiptMessage(
  userId: string,
  rawPhone: string,
  message: string,
  clientId?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  let validatedPhone: string;
  try {
    validatedPhone = validateBrazilianPhone(rawPhone);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const finalMessage = message;
  let finalClientId = clientId;

  if (clientId) {
    const { data: clientCheck } = await supabaseAdmin
      .from("users_clients")
      .select("id")
      .eq("id", clientId)
      .eq("user_id", userId)
      .maybeSingle();
    
    if (!clientCheck) {
      finalClientId = undefined;
    }
  }

  // --- 2. Rate Limit Checks ---
  // Check duplicate message to the same phone in the last 10 seconds
  const { data: recentDup } = await supabaseAdmin
    .from("whatsapp_message_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("phone", validatedPhone)
    .gt("created_at", new Date(Date.now() - 10000).toISOString())
    .limit(1);

  if (recentDup && recentDup.length > 0) {
    await logMessage(userId, validatedPhone, finalMessage, "rate_limited", "Duplicate message within 10 seconds", finalClientId);
    return { success: false, error: "Limite de envio: mensagem duplicada nos últimos 10 segundos." };
  }

  // Check burst rate limit per user (max 30 messages in the last 60 seconds)
  const { count } = await supabaseAdmin
    .from("whatsapp_message_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gt("created_at", new Date(Date.now() - 60000).toISOString());

  const MAX_MESSAGES_PER_MINUTE = 30;
  if (count !== null && count >= MAX_MESSAGES_PER_MINUTE) {
    await logMessage(userId, validatedPhone, finalMessage, "rate_limited", "Burst limit exceeded (30 msgs/min)", finalClientId);
    return { success: false, error: "Limite de taxa atingido. Máximo de 30 mensagens por minuto." };
  }

  // --- 3. Enforce Connection Check & Load Evolution API ---
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;

  if (!apiUrl || !apiKey) {
    const errorMsg = "Serviço de WhatsApp não configurado no servidor.";
    console.error("Evolution API Missing Env Variables:", { apiUrl, hasKey: !!apiKey });
    await logMessage(userId, validatedPhone, finalMessage, "failed", errorMsg, finalClientId);
    return { success: false, error: errorMsg };
  }

  // Enforce individual instance name based on userId
  const instance = `recebify_${userId.replace(/-/g, "_")}`;

  try {
    const { data: conn } = await supabaseAdmin
      .from("whatsapp_connections")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();

    if (!conn || conn.status !== "connected") {
      const errorMsg = "WhatsApp não conectado. Por favor, conecte seu WhatsApp nas Configurações antes de enviar recibos.";
      await logMessage(userId, validatedPhone, finalMessage, "failed", errorMsg, finalClientId);
      return { success: false, error: errorMsg };
    }
  } catch (err: any) {
    console.error("Failed to check WhatsApp connection status:", err);
    await logMessage(userId, validatedPhone, finalMessage, "failed", "Erro ao verificar status do WhatsApp", finalClientId);
    return { success: false, error: "Erro de rede ao validar conexão do WhatsApp." };
  }

  // --- 4. Call API ---
  try {
    const response = await fetch(`${apiUrl}/message/sendText/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey
      },
      body: JSON.stringify({
        number: validatedPhone,
        text: finalMessage
      })
    });

    if (!response.ok) {
      const responseText = await response.text();
      const errorDetail = `Status ${response.status}: ${responseText}`;
      await logMessage(userId, validatedPhone, finalMessage, "failed", errorDetail, finalClientId);
      return { success: false, error: `Falha no envio da Evolution API (${response.status})` };
    }

    const data = await response.json();
    const messageId = data?.key?.id || data?.messageId;

    await logMessage(userId, validatedPhone, finalMessage, "sent", undefined, finalClientId, messageId);
    return { success: true, messageId };
  } catch (err: any) {
    console.error("Evolution API Exception:", err);
    await logMessage(userId, validatedPhone, finalMessage, "failed", err.message || "Unknown error", finalClientId);
    return { success: false, error: "Erro de rede ao conectar à API de WhatsApp." };
  }
}

async function logMessage(
  userId: string,
  phone: string,
  message: string,
  status: string,
  errorMessage?: string,
  clientId?: string,
  messageId?: string
) {
  try {
    await supabaseAdmin.from("whatsapp_message_logs").insert({
      user_id: userId,
      client_id: clientId || null,
      phone,
      message,
      status,
      error_message: errorMessage || null,
      message_id: messageId || null,
      sent_at: status === "sent" ? new Date().toISOString() : null
    });
  } catch (err) {
    console.error("Failed to insert message log in DB:", err);
  }
}

export async function getWhatsAppInstanceStatus(
  userId: string,
  preventQr: boolean = false
): Promise<{ status: "connected" | "disconnected" | "connecting"; qrcode?: string; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!apiUrl || !apiKey) {
    return { status: "disconnected", error: "WhatsApp API is not configured on the server." };
  }

  const instanceName = `recebify_${userId.replace(/-/g, "_")}`;

  // Verify feature access (connect_whatsapp) before proceeding
  const hasFeature = await canAccessFeatureServer(userId, "connect_whatsapp");
  if (!hasFeature) {
    return { status: "disconnected", error: "Plano não permite conectar WhatsApp." };
  }

  try {
    // 1. Check connection state on Evolution API
    const stateRes = await fetch(`${apiUrl}/instance/connectionState/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    let stateData: any = null;
    if (stateRes.status === 404) {
      // Instance does not exist, let's create it
      console.log(`[WhatsApp Server] Creating instance for tenant ${userId}: ${instanceName}`);
      const createRes = await fetch(`${apiUrl}/instance/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": apiKey
        },
        body: JSON.stringify({
          instanceName,
          integration: "WHATSAPP-BAILEYS",
          qrcode: false
        })
      });

      if (!createRes.ok) {
        const txt = await createRes.text();
        return { status: "disconnected", error: `Failed to create instance: ${txt}` };
      }
    } else if (stateRes.ok) {
      stateData = await stateRes.json().catch(() => null);
      if (stateData) {
        const state = stateData?.instance?.state || stateData?.state;
        
        if (state === "open" || state === "CONNECTED") {
          await updateWhatsAppConnectionStatus(userId, instanceName, "connected");
          return { status: "connected" };
        }
        // Se estiver no estado connecting/CONNECTING, registramos no banco, mas não abortamos aqui.
        // Permitimos que tente obter o QR Code para pareamento.
        if (state === "connecting" || state === "CONNECTING") {
          await updateWhatsAppConnectionStatus(userId, instanceName, "connecting");
        }
      }
    }

    // If we only want to check state without generating QR, return now
    if (preventQr) {
      let finalStatus: "connected" | "disconnected" | "connecting" = "disconnected";
      if (stateData) {
        const state = stateData?.instance?.state || stateData?.state;
        if (state === "open" || state === "CONNECTED") {
          finalStatus = "connected";
        } else if (state === "connecting" || state === "CONNECTING") {
          finalStatus = "connecting";
        }
      }
      return { status: finalStatus };
    }

    // 2. If disconnected, check database cache to prevent rapid API calls
    const { data: connection } = await supabaseAdmin
      .from("whatsapp_connections")
      .select("token, status")
      .eq("user_id", userId)
      .maybeSingle();

    if (connection?.token) {
      try {
        const cache = JSON.parse(connection.token);
        if (cache?.qrcode && cache?.expiresAt && cache.expiresAt > Date.now()) {
          console.log(`[WhatsApp Server] Serving cached QR Code for tenant ${userId}`);
          return { status: "disconnected", qrcode: cache.qrcode };
        }
      } catch (e) {
        // Invalid json, ignore cache
      }
    }

    // 3. Fetch QR Code since it is not connected/connecting and cache is expired/missing
    console.log(`[WhatsApp Server] Fetching fresh QR Code from Evolution API for tenant ${userId}`);
    const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    if (!connectRes.ok) {
      const txt = await connectRes.text();
      const txtLower = txt.toLowerCase();
      // Se a falha for porque já está conectando, conectada ou processando, retornamos status "connecting"
      if (txtLower.includes("connecting") || txtLower.includes("already") || txtLower.includes("connected")) {
        return { status: "connecting" };
      }
      return { status: "disconnected", error: `Failed to fetch QR Code: ${txt}` };
    }

    const connectData = await connectRes.json();
    let qrCodeBase64 = "";
    if (typeof connectData === "string" && connectData.startsWith("data:image")) {
      qrCodeBase64 = connectData;
    } else if (connectData?.base64) {
      qrCodeBase64 = connectData.base64;
    } else if (connectData?.code) {
      qrCodeBase64 = connectData.code;
    }

    // Cache QR code in database for 40 seconds
    const cachePayload = JSON.stringify({
      qrcode: qrCodeBase64,
      expiresAt: Date.now() + 40000 // 40 seconds validity
    });

    await updateWhatsAppConnectionStatus(userId, instanceName, "disconnected", cachePayload);
    return { status: "disconnected", qrcode: qrCodeBase64 };
  } catch (err: any) {
    console.error(`Error in getWhatsAppInstanceStatus for tenant ${userId}:`, err);
    return { status: "disconnected", error: err.message };
  }
}

export async function disconnectWhatsApp(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!apiUrl || !apiKey) {
    return { success: false, error: "WhatsApp API is not configured on the server." };
  }

  const instanceName = `recebify_${userId.replace(/-/g, "_")}`;
  console.log(`[WhatsApp Server] Disconnecting/Deleting instance for tenant ${userId}`);

  try {
    // 1. Try to log out the instance first to notify WhatsApp
    try {
      await fetch(`${apiUrl}/instance/logout/${instanceName}`, {
        method: "DELETE",
        headers: { "apikey": apiKey }
      });
    } catch (e) {
      // Ignore logout errors if session is already dead
    }

    // 2. Delete the instance completely to ensure clean state
    const deleteRes = await fetch(`${apiUrl}/instance/delete/${instanceName}`, {
      method: "DELETE",
      headers: { "apikey": apiKey }
    });

    if (!deleteRes.ok && deleteRes.status !== 404) {
      const txt = await deleteRes.text();
      console.warn(`[WhatsApp Server] Delete warning for ${instanceName}: ${txt}`);
    }

    // 3. Clear database connection details
    await supabaseAdmin
      .from("profiles")
      .update({ whatsapp_connected: false })
      .eq("user_id", userId);

    await supabaseAdmin
      .from("whatsapp_connections")
      .update({
        status: "disconnected",
        connected_at: null,
        phone: null,
        phone_number: null,
        token: null // clears cached qr code too
      })
      .eq("user_id", userId);

    return { success: true };
  } catch (err: any) {
    console.error(`Error disconnecting WhatsApp for tenant ${userId}:`, err);
    return { success: false, error: err.message };
  }
}

async function updateWhatsAppConnectionStatus(
  userId: string,
  instanceName: string,
  status: "connected" | "disconnected" | "connecting",
  cacheToken: string | null = null
) {
  try {
    // Update profile
    await supabaseAdmin
      .from("profiles")
      .update({ whatsapp_connected: status === "connected" })
      .eq("user_id", userId);

    // Upsert whatsapp_connections row
    const { data: existing } = await supabaseAdmin
      .from("whatsapp_connections")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (existing) {
      const updatePayload: any = {
        status,
        instance_id: instanceName,
        connected_at: status === "connected" ? new Date().toISOString() : null
      };
      if (cacheToken !== null || status === "connected") {
        updatePayload.token = cacheToken; // store qr code or clear it
      }
      await supabaseAdmin
        .from("whatsapp_connections")
        .update(updatePayload)
        .eq("user_id", userId);
    } else {
      await supabaseAdmin
        .from("whatsapp_connections")
        .insert({
          user_id: userId,
          instance_id: instanceName,
          status,
          token: cacheToken,
          connected_at: status === "connected" ? new Date().toISOString() : null
        });
    }
  } catch (err) {
    console.error("DB update of whatsapp connection status failed:", err);
  }
}

// -------------------------------------------------------------------
// New function: initiate WhatsApp connection and return QR code for UI
// -------------------------------------------------------------------
export async function connectWhatsApp(userId: string): Promise<{ qrcode: string; error?: string }> {
  // Directly reuse the logic from getWhatsAppInstanceStatus which handles QR creation & caching
  const res = await getWhatsAppInstanceStatus(userId);
  if (res.error) {
    return { qrcode: "", error: res.error };
  }
  return { qrcode: res.qrcode || "" };
}

export function normalizeToE164(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");

  // If the number has 10 or 11 digits (Brazilian local number with DDD), prepend "55" (Brazil DDI)
  if (cleaned.length === 10 || cleaned.length === 11) {
    cleaned = "55" + cleaned;
  }

  // If it's a Brazilian number (starts with 55), perform additional checks
  if (cleaned.startsWith("55")) {
    const ddd = parseInt(cleaned.substring(2, 4), 10);
    if (ddd < 11 || ddd > 99) {
      throw new Error("DDD informado inválido.");
    }
    // Brazilian numbers must have 12 or 13 digits (with or without the 9th digit)
    if (cleaned.length < 12 || cleaned.length > 13) {
      throw new Error("Número de telefone inválido para o Brasil. Deve ter o formato DDD + número (ex: 11999998888).");
    }
  } else {
    // International E.164 length check (usually 10 to 15 digits)
    if (cleaned.length < 10 || cleaned.length > 15) {
      throw new Error("Número de telefone inválido. O formato deve ser E.164 internacional.");
    }
  }

  return cleaned;
}

export async function checkEvolutionApiSupportsPairing(apiUrl: string): Promise<boolean> {
  try {
    const res = await fetch(apiUrl, { method: "GET" });
    if (!res.ok) return false;
    const data = await res.json();
    const version = data?.version;
    if (!version) return false;

    const cleanedVersion = version.replace(/^v/i, "");
    const parts = cleanedVersion.split(".");
    const major = parseInt(parts[0], 10);
    const minor = parseInt(parts[1], 10);

    if (isNaN(major)) return false;

    if (major >= 2) return true;
    if (major === 1 && minor >= 5) return true;
    return false;
  } catch (err) {
    console.error("[WhatsApp Server] Error checking Evolution API version:", err);
    return false;
  }
}

async function getQrCodeFallback(userId: string, instanceName: string): Promise<{ success: boolean; fallbackToQr: boolean; qrcode?: string; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!apiUrl || !apiKey) {
    return { success: false, fallbackToQr: true, error: "Serviço de WhatsApp não configurado no servidor." };
  }

  try {
    const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    if (!connectRes.ok) {
      const txt = await connectRes.text();
      console.error(`[WhatsApp Server] Fallback QR generation failed:`, txt);
      return { success: false, fallbackToQr: true, error: "Não foi possível gerar o código de conexão agora. Verifique sua conexão e tente novamente em alguns segundos." };
    }

    const connectData = await connectRes.json();
    let qrCodeBase64 = "";
    if (typeof connectData === "string" && connectData.startsWith("data:image")) {
      qrCodeBase64 = connectData;
    } else if (connectData?.base64) {
      qrCodeBase64 = connectData.base64;
    } else if (connectData?.code) {
      qrCodeBase64 = connectData.code;
    }

    const cachePayload = JSON.stringify({
      qrcode: qrCodeBase64,
      expiresAt: Date.now() + 40000
    });

    await updateWhatsAppConnectionStatus(userId, instanceName, "disconnected", cachePayload);
    return { success: true, fallbackToQr: true, qrcode: qrCodeBase64 };
  } catch (err: any) {
    console.error(`[WhatsApp Server] Error in getQrCodeFallback:`, err);
    return { success: false, fallbackToQr: true, error: "Não foi possível gerar o código de conexão agora. Verifique sua conexão e tente novamente em alguns segundos." };
  }
}

export async function requestWhatsAppPairingCode(
  userId: string,
  rawPhone: string
): Promise<{ success: boolean; pairingCode?: string; qrcode?: string; fallbackToQr?: boolean; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!apiUrl || !apiKey) {
    return { success: false, error: "Serviço de WhatsApp não configurado no servidor." };
  }

  // 1. Validate & normalize phone
  let normalizedPhone: string;
  try {
    normalizedPhone = normalizeToE164(rawPhone);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  // 2. Verify feature access
  const hasFeature = await canAccessFeatureServer(userId, "connect_whatsapp");
  if (!hasFeature) {
    return { success: false, error: "Seu plano não permite conectar o WhatsApp." };
  }

  const instanceName = `recebify_${userId.replace(/-/g, "_")}`;

  try {
    // 3. Check connection state first (impedir conexão duplicada)
    const stateRes = await fetch(`${apiUrl}/instance/connectionState/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    let isConnected = false;
    if (stateRes.ok) {
      const stateData = await stateRes.json().catch(() => ({}));
      const state = stateData?.instance?.state || stateData?.state;
      if (state === "open" || state === "CONNECTED") {
        isConnected = true;
      }
    }

    // Also check database status
    const { data: conn } = await supabaseAdmin
      .from("whatsapp_connections")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();

    if (isConnected || (conn && conn.status === "connected")) {
      await updateWhatsAppConnectionStatus(userId, instanceName, "connected");
      return { success: false, error: "WhatsApp já está conectado nesta sessão. Desconecte a conexão atual antes de tentar conectar novamente." };
    }

    // 4. Detect if Evolution API supports pairing code
    const supportsPairing = await checkEvolutionApiSupportsPairing(apiUrl);
    if (!supportsPairing) {
      console.warn(`[WhatsApp Server] Evolution API version does not support pairing code. Falling back to QR code.`);
      const fallback = await getQrCodeFallback(userId, instanceName);
      return { success: false, fallbackToQr: true, qrcode: fallback.qrcode, error: fallback.error };
    }

    // 5. Delete existing instance to ensure clean state (qrcode: false)
    if (stateRes.status !== 404) {
      console.log(`[WhatsApp Server] Deleting instance to ensure clean slate (qrcode: false): ${instanceName}`);
      await fetch(`${apiUrl}/instance/delete/${instanceName}`, {
        method: "DELETE",
        headers: { "apikey": apiKey }
      }).catch((e) => console.error("[WhatsApp Server] Error deleting instance:", e));
    }

    // 6. Create instance with qrcode: false
    console.log(`[WhatsApp Server] Creating instance with qrcode: false: ${instanceName}`);
    const createRes = await fetch(`${apiUrl}/instance/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey
      },
      body: JSON.stringify({
        instanceName,
        integration: "WHATSAPP-BAILEYS",
        qrcode: false // Crucial: must be false to support pairing code connection!
      })
    });

    if (!createRes.ok) {
      const txt = await createRes.text();
      console.error(`[WhatsApp Server] Failed to create instance:`, txt);
      return { success: false, error: "Não foi possível gerar o código de conexão agora. Verifique sua conexão e tente novamente em alguns segundos." };
    }

    // 7. Request Pairing Code
    console.log(`[WhatsApp Server] Requesting pairing code for tenant ${userId} with phone ${normalizedPhone}`);
    const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}?number=${normalizedPhone}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    if (!connectRes.ok) {
      const txt = await connectRes.text();
      console.error(`[WhatsApp Server] Connect with pairing code failed:`, txt);
      const fallback = await getQrCodeFallback(userId, instanceName);
      return { success: false, fallbackToQr: true, qrcode: fallback.qrcode, error: fallback.error };
    }

    const connectData = await connectRes.json();
    if (connectData && connectData.pairingCode) {
      // Update database status and phone but do NOT store the pairing code itself in the DB
      await supabaseAdmin
        .from("whatsapp_connections")
        .update({
          status: "disconnected",
          phone_number: normalizedPhone,
          phone: normalizedPhone,
          token: null // Clear any cached QR code
        } as any)
        .eq("user_id", userId);

      return { success: true, pairingCode: connectData.pairingCode };
    } else {
      console.warn(`[WhatsApp Server] Connect response did not return pairingCode. Falling back to QR code.`);
      const fallback = await getQrCodeFallback(userId, instanceName);
      return { success: false, fallbackToQr: true, qrcode: fallback.qrcode, error: fallback.error };
    }
  } catch (err: any) {
    console.error(`[WhatsApp Server] Error in requestWhatsAppPairingCode:`, err);
    return { success: false, error: "Não foi possível gerar o código de conexão agora. Verifique sua conexão e tente novamente em alguns segundos." };
  }
}

// =============================================================================
// MULTI-INSTANCE MANAGEMENT FUNCTIONS (Business Tier)
// =============================================================================

export interface WhatsAppInstanceItem {
  id: string;
  name: string;
  instanceName: string;
  phoneNumber: string | null;
  status: "connected" | "disconnected" | "connecting";
  isDefault: boolean;
  connectedAt: string | null;
  createdAt: string;
  qrcode?: string;
}

/**
 * Lists all WhatsApp instances for a user.
 * Auto-creates default instance if none exists.
 */
export async function listWhatsAppInstances(userId: string): Promise<WhatsAppInstanceItem[]> {
  const hasFeature = await canAccessFeatureServer(userId, "connect_whatsapp");
  if (!hasFeature) return [];

  const { data: instances = [] } = await supabaseAdmin
    .from("whatsapp_instances")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  const instanceList = instances || [];

  // If no instances exist yet, initialize default legacy instance row
  if (instanceList.length === 0) {
    const legacyName = `recebify_${userId.replace(/-/g, "_")}`;
    const { data: created } = await supabaseAdmin
      .from("whatsapp_instances")
      .insert({
        user_id: userId,
        instance_name: legacyName,
        name: "WhatsApp Principal",
        is_default: true,
        status: "disconnected",
      })
      .select("*")
      .single();

    if (created) {
      return [{
        id: created.id,
        name: created.name,
        instanceName: created.instance_name,
        phoneNumber: created.phone_number,
        status: created.status as any,
        isDefault: created.is_default,
        connectedAt: created.connected_at,
        createdAt: created.created_at,
      }];
    }
  }

  return instanceList.map((inst: any) => ({
    id: inst.id,
    name: inst.name,
    instanceName: inst.instance_name,
    phoneNumber: inst.phone_number,
    status: inst.status as any,
    isDefault: inst.is_default,
    connectedAt: inst.connected_at,
    createdAt: inst.created_at,
  }));
}

/**
 * Creates a new WhatsApp instance.
 * Validated by DB Trigger & Server Function: Starter/Pro = max 1, Business = multiple.
 */
export async function createWhatsAppInstance(
  userId: string,
  name: string
): Promise<{ success: boolean; instanceId?: string; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;

  if (!apiUrl || !apiKey) {
    return { success: false, error: "Serviço WhatsApp não configurado no servidor." };
  }

  // 1. Check feature access
  const hasFeature = await canAccessFeatureServer(userId, "connect_whatsapp");
  if (!hasFeature) {
    return { success: false, error: "Seu plano não permite conectar WhatsApp." };
  }

  const isBusiness = await canAccessFeatureServer(userId, "multiple_whatsapps");

  // 2. Check current instance count
  const { data: existing = [] } = await supabaseAdmin
    .from("whatsapp_instances")
    .select("id")
    .eq("user_id", userId);

  const existingList = existing || [];

  if (!isBusiness && existingList.length >= 1) {
    return { success: false, error: "Múltiplas conexões são exclusivas do plano Business. Faça o upgrade para adicionar mais instâncias." };
  }

  const cleanName = (name || "").trim() || "Nova Conexão";
  const uniqueSuffix = Math.random().toString(36).slice(2, 7);
  const instanceName = `recebify_${userId.replace(/-/g, "_")}_${uniqueSuffix}`;
  const isDefault = existingList.length === 0;

  // 3. Create Evolution API instance
  try {
    const createRes = await fetch(`${apiUrl}/instance/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey,
      },
      body: JSON.stringify({
        instanceName,
        integration: "WHATSAPP-BAILEYS",
        qrcode: false,
      }),
    });

    if (!createRes.ok) {
      const txt = await createRes.text();
      console.error("[WhatsApp Multi] Evolution create failed:", txt);
    }
  } catch (err) {
    console.error("[WhatsApp Multi] Evolution API error:", err);
  }

  // 4. Insert row in DB (DB trigger trg_enforce_whatsapp_instances_plan protects here too)
  const { data: newRow, error: dbErr } = await supabaseAdmin
    .from("whatsapp_instances")
    .insert({
      user_id: userId,
      instance_name: instanceName,
      name: cleanName,
      is_default: isDefault,
      status: "disconnected",
    })
    .select("id")
    .single();

  if (dbErr) {
    if (dbErr.message.includes("plan_gate")) {
      return { success: false, error: "Múltiplas conexões de WhatsApp são exclusivas do plano Business." };
    }
    return { success: false, error: "Erro ao salvar nova instância: " + dbErr.message };
  }

  return { success: true, instanceId: newRow.id };
}

/**
 * Renames a WhatsApp instance name.
 */
export async function renameWhatsAppInstance(
  userId: string,
  instanceId: string,
  name: string
): Promise<{ success: boolean; error?: string }> {
  const cleanName = name.trim();
  if (!cleanName) return { success: false, error: "Nome é obrigatório." };

  const { error } = await supabaseAdmin
    .from("whatsapp_instances")
    .update({ name: cleanName, updated_at: new Date().toISOString() })
    .eq("id", instanceId)
    .eq("user_id", userId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Sets a specific instance as the default connection.
 */
export async function setDefaultWhatsAppInstance(
  userId: string,
  instanceId: string
): Promise<{ success: boolean; error?: string }> {
  // Reset all to false
  await supabaseAdmin
    .from("whatsapp_instances")
    .update({ is_default: false })
    .eq("user_id", userId);

  // Set chosen to true
  const { error } = await supabaseAdmin
    .from("whatsapp_instances")
    .update({ is_default: true, updated_at: new Date().toISOString() })
    .eq("id", instanceId)
    .eq("user_id", userId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Disconnects and deletes a specific instance.
 */
export async function deleteWhatsAppInstance(
  userId: string,
  instanceId: string
): Promise<{ success: boolean; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;

  const { data: instance } = await supabaseAdmin
    .from("whatsapp_instances")
    .select("instance_name, is_default")
    .eq("id", instanceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!instance) {
    return { success: false, error: "Instância não encontrada." };
  }

  // Delete from Evolution API
  if (apiUrl && apiKey) {
    try {
      await fetch(`${apiUrl}/instance/logout/${instance.instance_name}`, {
        method: "DELETE",
        headers: { "apikey": apiKey },
      });
      await fetch(`${apiUrl}/instance/delete/${instance.instance_name}`, {
        method: "DELETE",
        headers: { "apikey": apiKey },
      });
    } catch (e) {
      // Ignore Evolution network error on delete
    }
  }

  // Delete DB row
  const { error } = await supabaseAdmin
    .from("whatsapp_instances")
    .delete()
    .eq("id", instanceId)
    .eq("user_id", userId);

  if (error) return { success: false, error: error.message };

  // If deleted instance was default, set another instance as default
  if (instance.is_default) {
    const { data: remaining } = await supabaseAdmin
      .from("whatsapp_instances")
      .select("id")
      .eq("user_id", userId)
      .limit(1);

    if (remaining && remaining.length > 0) {
      await supabaseAdmin
        .from("whatsapp_instances")
        .update({ is_default: true })
        .eq("id", remaining[0].id);
    }
  }

  return { success: true };
}

/**
 * Fetches status / QR Code for a specific instance by instanceId.
 */
export async function getWhatsAppInstanceStatusForInstance(
  userId: string,
  instanceId?: string,
  preventQr: boolean = false
): Promise<{ status: "connected" | "disconnected" | "connecting"; qrcode?: string; instanceId?: string; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;

  if (!apiUrl || !apiKey) {
    return { status: "disconnected", error: "WhatsApp API não configurada no servidor." };
  }

  // Verify feature access
  const hasFeature = await canAccessFeatureServer(userId, "connect_whatsapp");
  if (!hasFeature) {
    return { status: "disconnected", error: "Seu plano não permite conectar WhatsApp." };
  }

  // Find target instance
  let targetInstance: any = null;
  if (instanceId) {
    const { data } = await supabaseAdmin
      .from("whatsapp_instances")
      .select("*")
      .eq("id", instanceId)
      .eq("user_id", userId)
      .maybeSingle();
    targetInstance = data;
  }

  if (!targetInstance) {
    // Lookup default or legacy instance
    const { data: defaultInst } = await supabaseAdmin
      .from("whatsapp_instances")
      .select("*")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    if (defaultInst) {
      targetInstance = defaultInst;
    } else {
      // Fallback: list first or create legacy default
      const list = await listWhatsAppInstances(userId);
      if (list.length > 0) {
        targetInstance = {
          id: list[0].id,
          instance_name: list[0].instanceName,
          status: list[0].status,
        };
      }
    }
  }

  if (!targetInstance) {
    return { status: "disconnected", error: "Nenhuma instância encontrada." };
  }

  const instanceName = targetInstance.instance_name;

  try {
    const stateRes = await fetch(`${apiUrl}/instance/connectionState/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey },
    });

    if (stateRes.status === 404) {
      // Create on Evolution API
      await fetch(`${apiUrl}/instance/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": apiKey },
        body: JSON.stringify({ instanceName, integration: "WHATSAPP-BAILEYS", qrcode: false }),
      });
    } else if (stateRes.ok) {
      const stateData = await stateRes.json().catch(() => null);
      const state = stateData?.instance?.state || stateData?.state;

      if (state === "open" || state === "CONNECTED") {
        await supabaseAdmin
          .from("whatsapp_instances")
          .update({ status: "connected", connected_at: new Date().toISOString() })
          .eq("id", targetInstance.id);
        return { status: "connected", instanceId: targetInstance.id };
      }
    }

    if (preventQr) {
      return { status: targetInstance.status || "disconnected", instanceId: targetInstance.id };
    }

    // Connect & get fresh QR
    const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey },
    });

    if (!connectRes.ok) {
      return { status: "disconnected", instanceId: targetInstance.id };
    }

    const connectData = await connectRes.json();
    let qrCodeBase64 = "";
    if (typeof connectData === "string" && connectData.startsWith("data:image")) {
      qrCodeBase64 = connectData;
    } else if (connectData?.base64) {
      qrCodeBase64 = connectData.base64;
    } else if (connectData?.code) {
      qrCodeBase64 = connectData.code;
    }

    return { status: "disconnected", qrcode: qrCodeBase64, instanceId: targetInstance.id };
  } catch (err: any) {
    return { status: "disconnected", error: err.message, instanceId: targetInstance.id };
  }
}

