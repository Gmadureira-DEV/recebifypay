import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendWhatsAppReceiptMessage } from "@/lib/server/whatsapp.server";

/**
 * Initiates the receipt generation and sending flow after a payment is confirmed.
 * Called automatically for Pro / Business plans.
 */
export async function processPaymentConfirmed(chargeId: string, userId: string) {
  try {
    // 1. Fetch the charge details to verify ownership and check its status
    const { data: charge, error: chargeErr } = await supabaseAdmin
      .from("charges")
      .select(`
        id,
        amount,
        client_id,
        status
      `)
      .eq("id", chargeId)
      .eq("user_id", userId)
      .maybeSingle();

    if (chargeErr || !charge) {
      console.error(`[Receipts Server] Charge ${chargeId} not found for user ${userId}:`, chargeErr);
      return { success: false, error: "Cobrança não encontrada." };
    }

    // 2. Prevent duplicate receipts
    const { data: existingReceipt } = await supabaseAdmin
      .from("receipts")
      .select("id, status")
      .eq("payment_id", chargeId)
      .maybeSingle();

    if (existingReceipt) {
      console.log(`[Receipts Server] Receipt already exists for charge ${chargeId}: ${existingReceipt.id}`);
      return { success: true, alreadyExists: true, receiptId: existingReceipt.id };
    }

    // 3. Fetch user plan details
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileErr) {
      console.error(`[Receipts Server] Profile load error for ${userId}:`, profileErr);
    }

    const plan = profile?.plan || "starter";

    // 4. Automatically generate and send receipt for Pro and Business plans
    if (plan === "pro" || plan === "business") {
      console.log(`[Receipts Server] Auto-generating receipt for Pro/Business user ${userId}, charge ${chargeId}`);
      return await generateAndSendReceipt(chargeId, userId, "automated");
    }

    // Starter plan: do not send automatically (manual trigger in UI needed)
    return { success: true, autoTriggered: false };
  } catch (err: any) {
    console.error(`[Receipts Server] processPaymentConfirmed exception:`, err);
    return { success: false, error: err.message || "Internal server error during confirmation." };
  }
}

/**
 * Core generation and sending logic.
 */
export async function generateAndSendReceipt(
  chargeId: string,
  userId: string,
  source: "automated" | "manual"
) {
  try {
    // 1. Fetch the charge and associated client details
    const { data: charge, error: chargeErr } = await supabaseAdmin
      .from("charges")
      .select(`
        id,
        amount,
        client_id,
        status,
        users_clients:client_id (
          id,
          name,
          phone,
          email
        )
      `)
      .eq("id", chargeId)
      .eq("user_id", userId)
      .maybeSingle();

    if (chargeErr || !charge) {
      return { success: false, error: "Cobrança não encontrada." };
    }

    // 2. Check if receipt already exists
    const { data: existingReceipt } = await supabaseAdmin
      .from("receipts")
      .select("id, status")
      .eq("payment_id", chargeId)
      .maybeSingle();

    let receiptId = existingReceipt?.id;

    if (!existingReceipt) {
      // Default receipt description
      const description = "Cobrança de Serviços";

      // Insert receipt into DB - receipt_number is generated automatically by sequence default
      const { data: newReceipt, error: insertErr } = await supabaseAdmin
        .from("receipts")
        .insert({
          user_id: userId,
          payment_id: chargeId,
          client_id: charge.client_id,
          amount: charge.amount,
          description,
          status: "pending"
        })
        .select("id")
        .single();

      if (insertErr || !newReceipt) {
        console.error("[Receipts Server] Insert receipt error:", insertErr);
        return { success: false, error: "Erro ao registrar o recibo no banco." };
      }
      receiptId = newReceipt.id;
    } else if (existingReceipt.status === "sent" && source === "manual") {
      // Prevent accidental duplicate send on manual clicks
      return { success: false, error: "Este recibo já foi enviado anteriormente." };
    }

    // 3. Dispatch WhatsApp transmission
    if (source === "automated") {
      // Non-blocking background execution for automated flow to prevent webhook blocking
      Promise.resolve().then(async () => {
        try {
          await executeWhatsAppSend(receiptId!, userId, charge);
        } catch (err) {
          console.error("[Receipts Server] Async WhatsApp send exception:", err);
        }
      });
      return { success: true, receiptId, status: "pending" };
    } else {
      // Blocking execution for manual flow to return state to user UI
      const sendResult = await executeWhatsAppSend(receiptId!, userId, charge);
      return {
        success: sendResult.success,
        receiptId,
        status: sendResult.success ? "sent" : "failed",
        error: sendResult.error
      };
    }
  } catch (err: any) {
    console.error("[Receipts Server] generateAndSendReceipt exception:", err);
    return { success: false, error: err.message || "Internal error generating receipt." };
  }
}

/**
 * Re-triggers receipt sending via WhatsApp.
 */
export async function resendReceiptWhatsApp(receiptId: string, userId: string) {
  try {
    const { data: receipt, error: recErr } = await supabaseAdmin
      .from("receipts")
      .select(`
        id,
        amount,
        payment_id,
        client_id,
        user_id,
        description,
        charges:payment_id (
          id,
          client_id,
          users_clients:client_id (
            id,
            name,
            phone
          )
        )
      `)
      .eq("id", receiptId)
      .maybeSingle();

    if (recErr || !receipt) {
      return { success: false, error: "Recibo não encontrado ou acesso não autorizado." };
    }

    // Verify permission (owner or team member)
    if (receipt.user_id !== userId) {
      const { data: membership } = await supabaseAdmin
        .from("team_members")
        .select("id")
        .eq("owner_id", receipt.user_id)
        .eq("member_id", userId)
        .maybeSingle();

      if (!membership) {
        return { success: false, error: "Acesso negado: Você não tem permissão para reenviar este recibo." };
      }
    }

    const charge = receipt.charges;
    if (!charge) {
      return { success: false, error: "Cobrança vinculada não encontrada." };
    }

    // Blocking manual resend execution using owner's user_id
    return await executeWhatsAppSend(receipt.id, receipt.user_id, charge);
  } catch (err: any) {
    console.error("[Receipts Server] resendReceiptWhatsApp exception:", err);
    return { success: false, error: err.message || "Internal error resending receipt." };
  }
}

/**
 * Internal helper to dispatch Evolution API request and update receipt status.
 */
async function executeWhatsAppSend(receiptId: string, userId: string, charge: any) {
  try {
    const { data: receipt } = await supabaseAdmin
      .from("receipts")
      .select("receipt_number, amount, description, issued_at")
      .eq("id", receiptId)
      .single();

    if (!receipt) {
      return { success: false, error: "Dados do recibo não encontrados." };
    }

    const clientName = charge.users_clients?.name || "Cliente";
    const clientPhone = charge.users_clients?.phone;

    if (!clientPhone) {
      await supabaseAdmin
        .from("receipts")
        .update({ status: "failed" })
        .eq("id", receiptId);
      return { success: false, error: "O cliente não possui telefone cadastrado." };
    }

    // Build the public link to view the receipt
    const defaultOrigin = process.env.NODE_ENV === "production" ? "https://recebifypay.site" : "http://localhost:3000";
    const origin = (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production")
      ? "https://recebifypay.site"
      : (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : defaultOrigin);
    const publicLink = `${origin}/recibo/${receiptId}`;

    const valorStr = Number(receipt.amount).toFixed(2).replace(".", ",");
    const descriptionText = receipt.description || "Serviços Prestados";

    // Fetch profile and settings to check for Business customizations
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();

    const isBusiness = profile?.plan === "business";
    let customSettings: any = null;

    if (isBusiness) {
      const { data } = await supabaseAdmin
        .from("receipt_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      customSettings = data;
    }

    const emitterName = customSettings?.company_name || customSettings?.trade_name || "Recebify Pay Partner";
    const customFooter = customSettings?.footer_message || "Obrigado pela preferência!";

    const dateObj = new Date(receipt.issued_at || new Date());
    const dataStr = dateObj.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const horaStr = dateObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

    // Format professional layout
    let messageText = "";

    if (isBusiness && customSettings?.custom_message) {
      // Custom template compiled with placeholders
      let customTemplate = customSettings.custom_message;
      customTemplate = customTemplate.replace(/\{\{cliente_nome\}\}/gi, clientName);
      customTemplate = customTemplate.replace(/\{\{valor\}\}/gi, `R$ ${valorStr}`);
      customTemplate = customTemplate.replace(/\{\{descricao\}\}/gi, descriptionText);
      customTemplate = customTemplate.replace(/\{\{data\}\}/gi, dataStr);
      customTemplate = customTemplate.replace(/\{\{hora\}\}/gi, horaStr);
      customTemplate = customTemplate.replace(/\{\{empresa\}\}/gi, emitterName);

      // Substituição dos placeholders de link
      customTemplate = customTemplate.replace(/\[link-do-recibo\]/gi, publicLink);
      customTemplate = customTemplate.replace(/\[link_recibo\]/gi, publicLink);
      customTemplate = customTemplate.replace(/\{\{link_recibo\}\}/gi, publicLink);
      customTemplate = customTemplate.replace(/\{\{link\}\}/gi, publicLink);

      if (customTemplate.includes(publicLink)) {
        messageText = customTemplate;
      } else {
        messageText = `${customTemplate}\n\n━━━━━━━━━━━━━━━━━━\n\n🧾 *DETALHES DO RECIBO*\n\nRecibo: *${receipt.receipt_number}*\nCliente: *${clientName}*\nDescrição: *${descriptionText}*\nValor: *R$ ${valorStr}*\nData/Hora: *${dataStr} às ${horaStr}*\n\nVisualizar completo:\n${publicLink}\n\n━━━━━━━━━━━━━━━━━━\n\n${customFooter}\n\nEste recibo foi gerado automaticamente pelo Recebify Pay.`;
      }
    } else {
      // Default layout
      messageText = `🧾 *RECIBO DE PAGAMENTO*\n\nRecibo: *${receipt.receipt_number}*\n\nOlá, ${clientName}!\n\nConfirmamos o recebimento do seu pagamento.\n\n━━━━━━━━━━━━━━━━━━\n\n*Cliente:*\n${clientName}\n\n*Descrição:*\n${descriptionText}\n\n*Valor:*\nR$ ${valorStr}\n\n*Forma de pagamento:*\nPix\n\n*Data:*\n${dataStr}\n\n*Hora:*\n${horaStr}\n\n*Status:*\n✅ Pagamento Confirmado\n\n━━━━━━━━━━━━━━━━━━\n\n${customFooter}\n\nEste recibo foi gerado automaticamente pelo Recebify Pay.\n\nVisualizar completo:\n${publicLink}`;
    }

    // Send through Evolution API
    const res = await sendWhatsAppReceiptMessage(
      userId,
      clientPhone,
      messageText,
      charge.client_id || undefined
    );

    if (res.success) {
      await supabaseAdmin
        .from("receipts")
        .update({
          status: "sent",
          sent_at: new Date().toISOString()
        })
        .eq("id", receiptId);
      return { success: true };
    } else {
      await supabaseAdmin
        .from("receipts")
        .update({ status: "failed" })
        .eq("id", receiptId);
      return { success: false, error: res.error || "Erro desconhecido ao enviar WhatsApp." };
    }
  } catch (err: any) {
    console.error("[Receipts Server] executeWhatsAppSend exception:", err);
    return { success: false, error: err.message || "Failed executing WhatsApp transmission." };
  }
}
