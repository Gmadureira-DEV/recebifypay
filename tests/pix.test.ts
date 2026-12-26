import { test } from "node:test";
import assert from "node:assert/strict";
import { createPixPayment, getPayment, paymentSettlesCharge, withPixCode } from "../src/lib/server/mercadopago-core.ts";

const charge = { id: "c1", user_id: "u1", amount: 49.9 };
const paid = { id: 7, status: "approved", currency_id: "BRL", transaction_amount: 49.9, external_reference: "c1" };

test("aceita pagamento aprovado do valor certo", () => {
  assert.equal(paymentSettlesCharge(paid, charge, "u1"), true);
});
test("recusa pendente, valor menor, outra cobrança, outra conta e outra moeda", () => {
  assert.equal(paymentSettlesCharge({ ...paid, status: "pending" }, charge, "u1"), false);
  assert.equal(paymentSettlesCharge({ ...paid, transaction_amount: 1 }, charge, "u1"), false);
  assert.equal(paymentSettlesCharge({ ...paid, external_reference: "c2" }, charge, "u1"), false);
  assert.equal(paymentSettlesCharge(paid, charge, "u2"), false);
  assert.equal(paymentSettlesCharge({ ...paid, currency_id: "USD" }, charge, "u1"), false);
});
test("cria Pix com idempotência e referência da cobrança", async () => {
  let sent: any;
  const fake = (async (url: string, init: any) => {
    sent = { url, init };
    return new Response(JSON.stringify({ id: 7, point_of_interaction: { transaction_data: { qr_code: "000201", qr_code_base64: "img" } } }), { status: 201 });
  }) as typeof fetch;
  const pix = await createPixPayment(
    { token: "T", chargeId: "c1", amount: 49.9, description: "d", payerEmail: "a@b.com", notificationUrl: "https://x/y", idempotencyKey: "k" },
    fake,
  );
  assert.deepEqual(pix, { paymentId: "7", copyPaste: "000201", qrBase64: "img" });
  assert.equal(sent.url, "https://api.mercadopago.com/v1/payments");
  assert.equal(sent.init.headers["X-Idempotency-Key"], "k");
  const body = JSON.parse(sent.init.body);
  assert.equal(body.payment_method_id, "pix");
  assert.equal(body.external_reference, "c1");
  assert.ok(Date.parse(body.date_of_expiration) > Date.now() + 29 * 86_400_000);
});
test("erro da API vira exceção sem vazar o token", async () => {
  const fake = (async () => new Response("{}", { status: 401 })) as typeof fetch;
  await assert.rejects(getPayment("SEGREDO", "7", fake), (e: Error) => e.message.includes("401") && !e.message.includes("SEGREDO"));
});
test("mensagem sempre leva o copia e cola quando existe", () => {
  assert.match(withPixCode("Chave Pix: 123", "000201"), /000201/);
  assert.equal(withPixCode("pague 000201", "000201"), "pague 000201");
  assert.equal(withPixCode("oi", null), "oi");
});
