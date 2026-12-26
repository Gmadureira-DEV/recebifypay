import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createPixPayment, getPayment, paymentSettlesCharge } from "./mercadopago-core";

const appUrl = () => (process.env.PUBLIC_APP_URL || "https://recebifypay.site").replace(/\/$/, "");

export async function getMpAccount(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("mercadopago_accounts")
    .select("access_token, webhook_key")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Erro ao ler conta Mercado Pago: ${error.message}`);
  return data;
}

/** Gera (ou reaproveita) o Pix da cobrança. Devolve null se a empresa não conectou o Mercado Pago. */
export async function ensurePixForCharge(chargeId: string, ownerId: string): Promise<string | null> {
  const account = await getMpAccount(ownerId);
  if (!account) return null;

  const { data: charge } = await supabaseAdmin
    .from("charges")
    .select("id, user_id, amount, status, mercadopago_payment_id, pix_copy_paste, users_clients:client_id(email)")
    .eq("id", chargeId)
    .eq("user_id", ownerId)
    .maybeSingle();
  if (!charge) throw new Error("Cobrança não encontrada.");
  if (["paid", "cancelled", "canceled"].includes(charge.status)) return null;

  // Um Pix vencido ou recusado é substituído por um novo.
  if (charge.mercadopago_payment_id && charge.pix_copy_paste) {
    const current = await getPayment(account.access_token, charge.mercadopago_payment_id);
    if (current.status === "pending") return charge.pix_copy_paste;
    if (current.status === "approved") return null;
  }

  const pix = await createPixPayment({
    token: account.access_token,
    chargeId: charge.id,
    amount: charge.amount,
    description: "Cobrança RecebifyPay",
    // O Mercado Pago exige e-mail do pagador; sem um, usamos um endereço técnico.
    payerEmail: (charge.users_clients as any)?.email || `cliente+${charge.id}@recebifypay.site`,
    notificationUrl: `${appUrl()}/api/mercadopago/webhook?k=${account.webhook_key}`,
    idempotencyKey: `${charge.id}-${Math.round(Number(charge.amount) * 100)}-${charge.mercadopago_payment_id ?? "novo"}`,
  });

  const { error } = await supabaseAdmin
    .from("charges")
    .update({
      mercadopago_payment_id: pix.paymentId,
      pix_copy_paste: pix.copyPaste,
      pix_qr_code: pix.qrBase64,
    })
    .eq("id", charge.id);
  if (error) throw new Error(`Erro ao salvar o Pix: ${error.message}`);
  return pix.copyPaste;
}

/** Trata o aviso do Mercado Pago. O aviso só traz o id: os dados vêm sempre da API deles. */
export async function handleMpNotification(webhookKey: string, paymentId: string) {
  const { data: account, error } = await supabaseAdmin
    .from("mercadopago_accounts")
    .select("user_id, access_token")
    .eq("webhook_key", webhookKey)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!account) return "ignorado";

  const payment = await getPayment(account.access_token, paymentId);
  if (!payment.external_reference) return "ignorado";

  const { data: charge, error: chargeError } = await supabaseAdmin
    .from("charges")
    .select("id, user_id, amount")
    .eq("id", payment.external_reference)
    .maybeSingle();
  if (chargeError) throw new Error(chargeError.message);
  if (!charge || !paymentSettlesCharge(payment, charge, account.user_id)) return "ignorado";

  // O filtro por status impede dar baixa (e emitir recibo) duas vezes.
  const { data: updated, error: updateError } = await supabaseAdmin
    .from("charges")
    .update({ status: "paid", paid_at: new Date().toISOString(), mercadopago_payment_id: String(payment.id) })
    .eq("id", charge.id)
    .neq("status", "paid")
    .select("id");
  if (updateError) throw new Error(updateError.message);
  if (!updated?.length) return "já pago";

  const { processPaymentConfirmed } = await import("./receipts.server");
  await processPaymentConfirmed(charge.id, charge.user_id);
  return "pago";
}
