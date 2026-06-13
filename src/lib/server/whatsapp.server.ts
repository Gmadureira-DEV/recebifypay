import { supabaseAdmin } from "@/integrations/supabase/client.server";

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
  chargeId?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  let validatedPhone: string;
  try {
    validatedPhone = validateBrazilianPhone(rawPhone);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  let finalMessage = message;
  let finalClientId = clientId;

  // --- 1. Load Dynamic Template & Variables if chargeId is provided ---
  if (chargeId) {
    try {
      // Fetch charge and client details
      const { data: charge, error: chargeErr } = await supabaseAdmin
        .from("charges")
        .select("amount, due_date, pix_copy_paste, client_id, users_clients:client_id(name)")
        .eq("id", chargeId)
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
      finalMessage = formatBillingMessage(
        template,
        clientName,
        companyName,
        charge.amount,
        charge.due_date || "",
        charge.pix_copy_paste,
        pixKey,
        pixReceiverName
      );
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
  userId: string
): Promise<{ status: "connected" | "disconnected"; qrcode?: string; error?: string }> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!apiUrl || !apiKey) {
    return { status: "disconnected", error: "WhatsApp API is not configured on the server." };
  }

  const instanceName = `recebify_${userId.replace(/-/g, "_")}`;

  try {
    // 1. Check connection state
    const stateRes = await fetch(`${apiUrl}/instance/connectionState/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    if (stateRes.status === 404) {
      // Instance does not exist, let's create it
      const createRes = await fetch(`${apiUrl}/instance/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": apiKey
        },
        body: JSON.stringify({
          instanceName,
          token: userId,
          qrcode: true
        })
      });

      if (!createRes.ok) {
        const txt = await createRes.text();
        return { status: "disconnected", error: `Failed to create instance: ${txt}` };
      }
    } else if (stateRes.ok) {
      const stateData = await stateRes.json();
      const state = stateData?.instance?.state || stateData?.state;
      if (state === "open" || state === "CONNECTED") {
        await updateWhatsAppConnectionStatus(userId, instanceName, "connected");
        return { status: "connected" };
      }
    }

    // 2. Fetch QR Code since it is not open/connected
    const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
      method: "GET",
      headers: { "apikey": apiKey }
    });

    if (!connectRes.ok) {
      const txt = await connectRes.text();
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

    await updateWhatsAppConnectionStatus(userId, instanceName, "disconnected");
    return { status: "disconnected", qrcode: qrCodeBase64 };
  } catch (err: any) {
    console.error("Error in getWhatsAppInstanceStatus:", err);
    return { status: "disconnected", error: err.message };
  }
}

async function updateWhatsAppConnectionStatus(
  userId: string,
  instanceName: string,
  status: "connected" | "disconnected"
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
      await supabaseAdmin
        .from("whatsapp_connections")
        .update({
          status,
          instance_id: instanceName,
          connected_at: status === "connected" ? new Date().toISOString() : null
        })
        .eq("user_id", userId);
    } else {
      await supabaseAdmin
        .from("whatsapp_connections")
        .insert({
          user_id: userId,
          instance_id: instanceName,
          status,
          connected_at: status === "connected" ? new Date().toISOString() : null
        });
    }
  } catch (err) {
    console.error("DB update of whatsapp connection status failed:", err);
  }
}
