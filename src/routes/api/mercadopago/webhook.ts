import { createFileRoute } from "@tanstack/react-router";
import { handleMpNotification } from "@/lib/server/mercadopago.server";

export const Route = createFileRoute("/api/mercadopago/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const body = (await request.json().catch(() => ({}))) as { type?: string; data?: { id?: unknown } };
        const key = url.searchParams.get("k") ?? "";
        const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
        const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");

        if (!/^[0-9a-f-]{36}$/i.test(key) || type !== "payment" || !/^\d+$/.test(id)) {
          return new Response("ignorado", { status: 200 });
        }
        try {
          return new Response(await handleMpNotification(key, id), { status: 200 });
        } catch (err) {
          console.error("Webhook Mercado Pago:", err);
          return new Response("erro", { status: 500 }); // o Mercado Pago tenta de novo
        }
      },
    },
  },
});
