import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getMercadoPagoStatusServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getMpAccount } = await import("./server/mercadopago.server");
    return { connected: !!(await getMpAccount(context.userId)) };
  });

export const connectMercadoPagoServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ accessToken: z.string().trim().min(20).max(300) }).parse(data))
  .handler(async ({ context, data }) => {
    const { getAccount } = await import("./server/mercadopago-core");
    await getAccount(data.accessToken); // recusa token inválido antes de salvar
    const { error } = await supabaseAdmin
      .from("mercadopago_accounts")
      .upsert({ user_id: context.userId, access_token: data.accessToken }, { onConflict: "user_id" });
    if (error) throw new Error("Não foi possível salvar o token.");
    return { connected: true };
  });

export const disconnectMercadoPagoServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await supabaseAdmin.from("mercadopago_accounts").delete().eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível desconectar.");
    return { connected: false };
  });

export const generatePixServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ chargeId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { data: charge } = await supabaseAdmin
      .from("charges")
      .select("user_id")
      .eq("id", data.chargeId)
      .maybeSingle();
    if (!charge) throw new Error("Cobrança não encontrada.");
    if (charge.user_id !== context.userId) {
      const { data: member } = await supabaseAdmin
        .from("team_members")
        .select("id")
        .eq("owner_id", charge.user_id)
        .eq("member_id", context.userId)
        .maybeSingle();
      if (!member) throw new Error("Acesso negado.");
    }
    const { ensurePixForCharge } = await import("./server/mercadopago.server");
    return { code: await ensurePixForCharge(data.chargeId, charge.user_id) };
  });
