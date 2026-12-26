// Chamadas e regras do Mercado Pago sem dependências, para poder testar isoladamente.
const API = "https://api.mercadopago.com";

export interface MpPayment {
  id: number | string;
  status: string;
  currency_id: string;
  transaction_amount: number;
  external_reference: string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } };
}

async function call(token: string, path: string, init: RequestInit, fetcher: typeof fetch) {
  const res = await fetcher(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Mercado Pago respondeu ${res.status}`);
  return res.json();
}

export function getAccount(token: string, fetcher: typeof fetch = fetch): Promise<{ id: number }> {
  return call(token, "/users/me", { method: "GET" }, fetcher);
}

export function getPayment(token: string, id: string, fetcher: typeof fetch = fetch): Promise<MpPayment> {
  return call(token, `/v1/payments/${encodeURIComponent(id)}`, { method: "GET" }, fetcher);
}

export async function createPixPayment(
  input: {
    token: string;
    chargeId: string;
    amount: number;
    description: string;
    payerEmail: string;
    notificationUrl: string;
    idempotencyKey: string;
  },
  fetcher: typeof fetch = fetch,
) {
  const payment: MpPayment = await call(
    input.token,
    "/v1/payments",
    {
      method: "POST",
      headers: { "X-Idempotency-Key": input.idempotencyKey },
      body: JSON.stringify({
        transaction_amount: Number(input.amount),
        payment_method_id: "pix",
        description: input.description,
        external_reference: input.chargeId,
        notification_url: input.notificationUrl,
        // 30 dias, para o código continuar válido entre os lembretes.
        date_of_expiration: new Date(Date.now() + 30 * 86_400_000 - 60_000).toISOString().replace("Z", "+00:00"),
        payer: { email: input.payerEmail },
      }),
    },
    fetcher,
  );
  const data = payment.point_of_interaction?.transaction_data;
  if (!data?.qr_code) throw new Error("Mercado Pago não devolveu o código Pix");
  return { paymentId: String(payment.id), copyPaste: data.qr_code, qrBase64: data.qr_code_base64 ?? null };
}

/** Só dá baixa se o pagamento foi aprovado, é desta cobrança, desta conta e cobre o valor. */
export function paymentSettlesCharge(
  payment: MpPayment,
  charge: { id: string; user_id: string; amount: number },
  accountUserId: string,
) {
  return (
    payment.status === "approved" &&
    payment.currency_id === "BRL" &&
    payment.external_reference === charge.id &&
    charge.user_id === accountUserId &&
    Math.round(payment.transaction_amount * 100) >= Math.round(Number(charge.amount) * 100)
  );
}

/** Garante o copia e cola na mensagem, mesmo que o modelo só cite a chave Pix. */
export function withPixCode(message: string, code: string | null | undefined) {
  if (!code || message.includes(code)) return message;
  return `${message}\n\nPix Copia e Cola:\n${code}`;
}
