import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  sendWhatsAppMessage,
  getWhatsAppInstanceStatus,
  disconnectWhatsApp,
  requestWhatsAppPairingCode,
  listWhatsAppInstances,
  createWhatsAppInstance,
  renameWhatsAppInstance,
  setDefaultWhatsAppInstance,
  deleteWhatsAppInstance,
  getWhatsAppInstanceStatusForInstance,
  type WhatsAppInstanceItem,
} from "@/lib/server/whatsapp.server";

export type { WhatsAppInstanceItem };

export const sendWhatsAppServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      phone: z.string().min(1, "Telefone é obrigatório"),
      message: z.string().optional(),
      clientId: z.string().uuid().optional(),
      chargeId: z.string().uuid().optional(),
      instanceId: z.string().uuid().optional(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const result = await sendWhatsAppMessage(
      userId,
      data.phone,
      data.message || "",
      data.clientId,
      data.chargeId,
      data.instanceId
    );
    return result;
  });

export const getWhatsAppStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      preventQr: z.boolean().optional(),
    }).parse(data ?? {})
  )
  .handler(async ({ context, data }) => {
    return await getWhatsAppInstanceStatus(context.userId, data?.preventQr);
  });

export const disconnectWhatsAppFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return await disconnectWhatsApp(context.userId);
  });

export const requestWhatsAppPairingCodeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      phone: z.string().min(1, "Telefone é obrigatório"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    return await requestWhatsAppPairingCode(context.userId, data.phone);
  });

// --- MULTI-INSTANCE SERVER FUNCTIONS (Business) ---

export const listWhatsAppInstancesServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return await listWhatsAppInstances(context.userId);
  });

export const createWhatsAppInstanceServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      name: z.string().min(1, "Nome da conexão é obrigatório"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    return await createWhatsAppInstance(context.userId, data.name);
  });

export const renameWhatsAppInstanceServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      instanceId: z.string().uuid(),
      name: z.string().min(1, "Nome é obrigatório"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    return await renameWhatsAppInstance(context.userId, data.instanceId, data.name);
  });

export const setDefaultWhatsAppInstanceServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      instanceId: z.string().uuid(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    return await setDefaultWhatsAppInstance(context.userId, data.instanceId);
  });

export const deleteWhatsAppInstanceServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      instanceId: z.string().uuid(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    return await deleteWhatsAppInstance(context.userId, data.instanceId);
  });

export const getWhatsAppInstanceStatusForInstanceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      instanceId: z.string().uuid().optional(),
      preventQr: z.boolean().optional(),
    }).parse(data ?? {})
  )
  .handler(async ({ context, data }) => {
    return await getWhatsAppInstanceStatusForInstance(context.userId, data?.instanceId, data?.preventQr);
  });



