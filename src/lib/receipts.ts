import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Server Functions definition

/**
 * Confirms payment for a charge and automatically triggers receipt generation for Pro/Business.
 */
export const confirmPaymentServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      chargeId: z.string().uuid()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const chargeId = data.chargeId;

    // Fetch the charge owner
    const { data: charge } = await supabaseAdmin
      .from("charges")
      .select("user_id")
      .eq("id", chargeId)
      .maybeSingle();

    if (!charge) {
      throw new Error("Cobrança não encontrada.");
    }

    // Verify permission
    if (charge.user_id !== userId) {
      const { data: membership } = await supabaseAdmin
        .from("team_members")
        .select("id")
        .eq("owner_id", charge.user_id)
        .eq("member_id", userId)
        .maybeSingle();

      if (!membership) {
        throw new Error("Acesso negado: Você não tem permissão para confirmar este pagamento.");
      }
    }

    // 1. Update the charge in the database as paid
    const { error: updateErr } = await supabaseAdmin
      .from("charges")
      .update({
        status: "paid",
        paid_at: new Date().toISOString()
      })
      .eq("id", chargeId);

    if (updateErr) {
      throw new Error(`Erro ao atualizar cobrança: ${updateErr.message}`);
    }

    // 2. Trigger automatic receipt flow (non-blocking server side checks using owner's user_id)
    const { processPaymentConfirmed } = await import("./server/receipts.server");
    const result = await processPaymentConfirmed(chargeId, charge.user_id);

    return result;
  });

/**
 * Manually generates and sends a receipt (Starter plan).
 */
export const generateAndSendReceiptServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      chargeId: z.string().uuid()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const chargeId = data.chargeId;

    // Fetch the charge owner
    const { data: charge } = await supabaseAdmin
      .from("charges")
      .select("user_id")
      .eq("id", chargeId)
      .maybeSingle();

    if (!charge) {
      throw new Error("Cobrança não encontrada.");
    }

    // Verify permission
    if (charge.user_id !== userId) {
      const { data: membership } = await supabaseAdmin
        .from("team_members")
        .select("id")
        .eq("owner_id", charge.user_id)
        .eq("member_id", userId)
        .maybeSingle();

      if (!membership) {
        throw new Error("Acesso negado: Você não tem permissão para emitir recibo para esta cobrança.");
      }
    }

    const { generateAndSendReceipt } = await import("./server/receipts.server");
    return await generateAndSendReceipt(chargeId, charge.user_id, "manual");
  });

/**
 * Resends an existing receipt via WhatsApp.
 */
export const resendReceiptServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      receiptId: z.string().uuid()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const receiptId = data.receiptId;

    const { resendReceiptWhatsApp } = await import("./server/receipts.server");
    return await resendReceiptWhatsApp(receiptId, userId);
  });

/**
 * Fetches a list of receipts with search and filters.
 */
export const listReceiptsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      search: z.string().optional(),
      status: z.string().optional(),
      simulatedUserId: z.string().uuid().optional()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    let effectiveOwnerId = userId;

    // 1. If simulatedUserId is provided, verify calling user is admin
    if (data.simulatedUserId && data.simulatedUserId !== userId) {
      const { data: adminRole } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();

      if (adminRole?.role === "admin") {
        effectiveOwnerId = data.simulatedUserId;
      } else {
        throw new Error("Acesso negado: Somente administradores podem simular outros usuários.");
      }
    } else {
      // 2. Resolve effective owner ID if user is a team member
      const { data: membership } = await supabaseAdmin
        .from("team_members")
        .select("owner_id")
        .eq("member_id", userId)
        .maybeSingle();

      effectiveOwnerId = membership?.owner_id || userId;
    }

    let query = supabaseAdmin
      .from("receipts")
      .select(`
        id,
        amount,
        description,
        receipt_number,
        issued_at,
        sent_at,
        status,
        payment_id,
        users_clients!client_id (
          id,
          name,
          phone
        )
      `)
      .eq("user_id", effectiveOwnerId)
      .order("issued_at", { ascending: false });

    if (data.status && data.status !== "all") {
      query = query.eq("status", data.status);
    }

    const { data: receipts, error } = await query;

    if (error) {
      throw new Error(`Erro ao listar recibos: ${error.message}`);
    }

    // Client-side text search (ripgrep / query search inside names)
    let filtered = receipts || [];
    if (data.search && data.search.trim()) {
      const searchLower = data.search.toLowerCase();
      filtered = filtered.filter((r: any) =>
        r.users_clients?.name?.toLowerCase().includes(searchLower) ||
        r.receipt_number?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  });

/**
 * Fetches full receipt details and historical timeline.
 */
export const getReceiptDetailsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      receiptId: z.string().uuid()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const receiptId = data.receiptId;

    // Fetch the receipt
    const { data: receipt, error } = await supabaseAdmin
      .from("receipts")
      .select(`
        id,
        amount,
        description,
        receipt_number,
        issued_at,
        sent_at,
        status,
        pdf_url,
        payment_id,
        user_id,
        updated_at,
        users_clients:client_id (
          id,
          name,
          phone,
          email
        ),
        charges:payment_id (
          id,
          paid_at,
          due_date,
          status
        )
      `)
      .eq("id", receiptId)
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao carregar detalhes: ${error.message}`);
    }

    if (!receipt) {
      throw new Error("Recibo não encontrado.");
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
        throw new Error("Acesso negado: Você não tem permissão para visualizar este recibo.");
      }
    }

    // Build timeline history
    const timeline = [];
    const charge = receipt.charges as any;

    if (charge?.due_date) {
      timeline.push({
        event: "Cobrança vencendo em",
        date: charge.due_date,
        type: "info"
      });
    }

    timeline.push({
      event: "Recibo emitido no sistema",
      date: receipt.issued_at,
      type: "system"
    });

    if (charge?.paid_at) {
      timeline.push({
        event: "Pagamento confirmado",
        date: charge.paid_at,
        type: "success"
      });
    }

    if (receipt.sent_at) {
      timeline.push({
        event: "Enviado ao cliente por WhatsApp",
        date: receipt.sent_at,
        type: "sent"
      });
    } else if (receipt.status === "failed") {
      timeline.push({
        event: "Falha no envio do WhatsApp",
        date: receipt.updated_at || receipt.issued_at,
        type: "failed"
      });
    } else {
      timeline.push({
        event: "Envio de recibo pendente",
        date: receipt.issued_at,
        type: "pending"
      });
    }

    return {
      receipt,
      timeline
    };
  });

/**
 * Public function to fetch details of a receipt by its UUID (without auth check).
 */
export const getPublicReceiptServerFn = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({
      receiptId: z.string().uuid()
    }).parse(data)
  )
  .handler(async ({ data }) => {
    const receiptId = data.receiptId;

    const { data: receipt, error } = await supabaseAdmin
      .from("receipts")
      .select(`
        id,
        amount,
        description,
        receipt_number,
        issued_at,
        sent_at,
        status,
        pdf_url,
        payment_id,
        user_id,
        users_clients:client_id (
          id,
          name,
          phone,
          email
        ),
        charges:payment_id (
          id,
          paid_at,
          due_date,
          status
        )
      `)
      .eq("id", receiptId)
      .maybeSingle();

    if (error || !receipt) {
      throw new Error("Recibo não encontrado ou inválido.");
    }

    // Fetch profile to verify plan and metadata
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan, company_name, business_name, display_name")
      .eq("user_id", receipt.user_id)
      .maybeSingle();

    const isBusiness = profile?.plan === "business";
    let customSettings: any = null;

    if (isBusiness) {
      const { data } = await supabaseAdmin
        .from("receipt_settings")
        .select("*")
        .eq("user_id", receipt.user_id)
        .maybeSingle();
      customSettings = data;
    }

    // Fetch the tenant's custom page settings or fallback info
    const { data: company } = await supabaseAdmin
      .from("company_settings")
      .select("company_name, pix_receiver_name")
      .eq("user_id", receipt.user_id)
      .maybeSingle();

    const emitterName = customSettings?.company_name || company?.company_name || profile?.company_name || profile?.business_name || profile?.display_name || "Recebify Pay Partner";

    return {
      receipt,
      emitterName,
      customSettings
    };
  });

/**
 * Loads custom receipt settings for the authenticated user.
 * SECURITY: Gated to Business plan — same check as SAVE.
 */
export const getReceiptSettingsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    // Validate Business plan access (mirrors the SAVE validation)
    const { canAccessFeatureServer } = await import("./gating.server");
    const hasAccess = await canAccessFeatureServer(userId, "team_system"); // team_system = business plan

    // Double-check profile plan directly
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();

    if (!hasAccess && profile?.plan !== "business") {
      throw new Error("Acesso negado: Personalização de recibos é exclusiva do plano Business.");
    }

    const { data, error } = await supabaseAdmin
      .from("receipt_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("[Get Receipt Settings] DB Error:", error);
      throw new Error("Erro ao carregar configurações de recibo.");
    }

    return data || null;
  });

/**
 * Saves custom receipt settings for the authenticated user.
 * Gated exclusively for Business plan users.
 */
export const saveReceiptSettingsServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      company_name: z.string().nullable().optional(),
      trade_name: z.string().nullable().optional(),
      logo_url: z.string().nullable().optional(),
      primary_color: z.string(),
      title_color: z.string(),
      accent_color: z.string(),
      footer_message: z.string().nullable().optional(),
      custom_message: z.string().nullable().optional(),
      cnpj: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      website: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Validate Business plan access
    const { canAccessFeatureServer } = await import("./gating.server");
    const hasAccess = await canAccessFeatureServer(userId, "team_system"); // checks if plan is business
    
    // Fallback: check profile plan directly as well to be completely certain
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();
      
    if (!hasAccess && profile?.plan !== "business") {
      throw new Error("Acesso negado: Personalização de recibos é um recurso exclusivo do plano Business.");
    }

    const { data: existing } = await supabaseAdmin
      .from("receipt_settings")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    let error;
    if (existing) {
      const { error: err } = await supabaseAdmin
        .from("receipt_settings")
        .update({
          company_name: data.company_name,
          trade_name: data.trade_name,
          logo_url: data.logo_url,
          primary_color: data.primary_color,
          title_color: data.title_color,
          accent_color: data.accent_color,
          footer_message: data.footer_message,
          custom_message: data.custom_message,
          cnpj: data.cnpj,
          phone: data.phone,
          email: data.email,
          website: data.website,
          address: data.address,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);
      error = err;
    } else {
      const { error: err } = await supabaseAdmin
        .from("receipt_settings")
        .insert({
          user_id: userId,
          company_name: data.company_name,
          trade_name: data.trade_name,
          logo_url: data.logo_url,
          primary_color: data.primary_color,
          title_color: data.title_color,
          accent_color: data.accent_color,
          footer_message: data.footer_message,
          custom_message: data.custom_message,
          cnpj: data.cnpj,
          phone: data.phone,
          email: data.email,
          website: data.website,
          address: data.address,
        });
      error = err;
    }

    if (error) {
      console.error("[Save Receipt Settings] DB Error:", error);
      throw new Error("Erro ao salvar configurações de recibo: " + error.message);
    }

    return { success: true };
  });

