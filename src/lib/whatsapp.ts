import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendWhatsAppMessage, getWhatsAppInstanceStatus, disconnectWhatsApp } from "@/lib/server/whatsapp.server";

export const sendWhatsAppServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      phone: z.string().min(1, "Telefone é obrigatório"),
      message: z.string().optional(),
      clientId: z.string().uuid().optional(),
      chargeId: z.string().uuid().optional(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const result = await sendWhatsAppMessage(
      userId,
      data.phone,
      data.message || "",
      data.clientId,
      data.chargeId
    );
    return result;
  });

export const getWhatsAppStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return await getWhatsAppInstanceStatus(context.userId);
  });

export const disconnectWhatsAppFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return await disconnectWhatsApp(context.userId);
  });

