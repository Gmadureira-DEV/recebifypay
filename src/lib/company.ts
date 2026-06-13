import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getCompanySettingsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    const { data, error } = await supabaseAdmin
      .from("company_settings")
      .select("company_name, pix_key_type, pix_key, pix_receiver_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("[Get Company Settings] DB Error:", error);
      throw new Error("Erro ao carregar configurações de recebimento.");
    }

    return data || null;
  });

export const saveCompanySettingsServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      companyName: z.string().min(1, "Nome da empresa é obrigatório"),
      pixReceiverName: z.string().min(1, "Favorecido é obrigatório"),
      pixKeyType: z.string().min(1, "Tipo da chave é obrigatório"),
      pixKey: z.string().min(1, "Chave PIX é obrigatória"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    
    const { data: existing } = await supabaseAdmin
      .from("company_settings")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    let error;
    if (existing) {
      const { error: err } = await supabaseAdmin
        .from("company_settings")
        .update({
          company_name: data.companyName,
          pix_receiver_name: data.pixReceiverName,
          pix_key_type: data.pixKeyType,
          pix_key: data.pixKey,
        })
        .eq("user_id", userId);
      error = err;
    } else {
      const { error: err } = await supabaseAdmin
        .from("company_settings")
        .insert({
          user_id: userId,
          company_name: data.companyName,
          pix_receiver_name: data.pixReceiverName,
          pix_key_type: data.pixKeyType,
          pix_key: data.pixKey,
        });
      error = err;
    }

    if (error) {
      console.error("[Save Company Settings] DB Error:", error);
      throw new Error("Erro ao salvar configurações de recebimento.");
    }

    return { success: true };
  });
