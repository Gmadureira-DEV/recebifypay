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

export async function sendWhatsAppMessage(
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

  // --- 1. Rate Limit Checks ---

  // Check duplicate message to the same phone in the last 10 seconds
  const { data: recentDup } = await supabaseAdmin
    .from("whatsapp_message_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("phone", validatedPhone)
    .gt("created_at", new Date(Date.now() - 10000).toISOString())
    .limit(1);

  if (recentDup && recentDup.length > 0) {
    await logMessage(userId, validatedPhone, message, "rate_limited", "Duplicate message within 10 seconds", clientId);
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
    await logMessage(userId, validatedPhone, message, "rate_limited", "Burst limit exceeded (30 msgs/min)", clientId);
    return { success: false, error: "Limite de taxa atingido. Máximo de 30 mensagens por minuto." };
  }

  // --- 2. Call Evolution API ---
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE_NAME || "recebify";

  if (!apiUrl || !apiKey) {
    const errorMsg = "Serviço de WhatsApp não configurado no servidor.";
    console.error("Evolution API Missing Env Variables:", { apiUrl, hasKey: !!apiKey });
    await logMessage(userId, validatedPhone, message, "failed", errorMsg, clientId);
    return { success: false, error: errorMsg };
  }

  try {
    const response = await fetch(`${apiUrl}/message/sendText/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey
      },
      body: JSON.stringify({
        number: validatedPhone,
        text: message
      })
    });

    if (!response.ok) {
      const responseText = await response.text();
      const errorDetail = `Status ${response.status}: ${responseText}`;
      await logMessage(userId, validatedPhone, message, "failed", errorDetail, clientId);
      return { success: false, error: `Falha no envio da Evolution API (${response.status})` };
    }

    const data = await response.json();
    const messageId = data?.key?.id || data?.messageId;

    await logMessage(userId, validatedPhone, message, "sent", undefined, clientId, messageId);
    return { success: true, messageId };
  } catch (err: any) {
    console.error("Evolution API Exception:", err);
    await logMessage(userId, validatedPhone, message, "failed", err.message || "Unknown error", clientId);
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
