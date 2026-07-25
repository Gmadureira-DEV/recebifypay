import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "./gating.server";

export const getCompanySettingsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    
    // Validate basic access
    const hasAccess = await canAccessFeatureServer(userId, "basic_dashboard");
    if (!hasAccess) {
      throw new Error("Acesso negado: Período de teste expirou.");
    }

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
    
    const hasAccess = await canAccessFeatureServer(userId, "basic_dashboard");
    if (!hasAccess) {
      throw new Error("Acesso negado: Período de teste expirou.");
    }
    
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

// --- TEAM MANAGEMENT (Business) ---

export const getTeamMembersServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    
    const hasAccess = await canAccessFeatureServer(userId, "team_system");
    if (!hasAccess) {
      throw new Error("Recurso exclusivo do plano Business.");
    }

    const { data, error } = await supabaseAdmin
      .from("team_members")
      .select(`
        id,
        owner_id,
        member_id,
        role,
        profiles:member_id (
          display_name,
          email
        )
      `)
      .eq("owner_id", userId);

    if (error) {
      console.error("[Get Team Members] DB Error:", error);
      throw new Error("Erro ao carregar membros da equipe.");
    }

    return data || [];
  });

export const addTeamMemberServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      email: z.string().email("E-mail inválido"),
      role: z.enum(["admin", "staff"])
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    
    const hasAccess = await canAccessFeatureServer(userId, "team_system");
    if (!hasAccess) {
      throw new Error("Recurso exclusivo do plano Business.");
    }

    // Find profiles with this email
    const { data: invitee, error: findErr } = await supabaseAdmin
      .from("profiles")
      .select("user_id")
      .eq("email", data.email.trim().toLowerCase())
      .maybeSingle();

    if (findErr || !invitee) {
      throw new Error("Usuário com este e-mail não encontrado no sistema. Peça para ele se cadastrar primeiro.");
    }

    if (invitee.user_id === userId) {
      throw new Error("Você não pode convidar a si mesmo.");
    }

    const { error: insertErr } = await supabaseAdmin
      .from("team_members")
      .insert({
        owner_id: userId,
        member_id: invitee.user_id,
        role: data.role
      });

    if (insertErr) {
      console.error("[Add Team Member] DB Error:", insertErr);
      throw new Error("Este usuário já faz parte da sua equipe ou convite falhou.");
    }

    return { success: true };
  });

export const removeTeamMemberServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ memberId: z.string() }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    
    const hasAccess = await canAccessFeatureServer(userId, "team_system");
    if (!hasAccess) {
      throw new Error("Recurso exclusivo do plano Business.");
    }

    const { error } = await supabaseAdmin
      .from("team_members")
      .delete()
      .eq("id", data.memberId)
      .eq("owner_id", userId);

    if (error) {
      console.error("[Remove Team Member] DB Error:", error);
      throw new Error("Erro ao remover membro da equipe.");
    }

    return { success: true };
  });

// --- CUSTOM PAYMENT PAGES (Business) ---

export const getCustomPaymentPageServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    
    const hasAccess = await canAccessFeatureServer(userId, "custom_payment_page");
    if (!hasAccess) {
      throw new Error("Recurso exclusivo do plano Business.");
    }

    const { data, error } = await supabaseAdmin
      .from("custom_payment_pages")
      .select("company_name, logo_url, theme_color, layout")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("[Get Custom Payment Page] DB Error:", error);
      throw new Error("Erro ao carregar personalização de pagamento.");
    }

    return data || null;
  });

export const saveCustomPaymentPageServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      companyName: z.string().min(1, "Nome da empresa é obrigatório"),
      logoUrl: z.string().optional().nullable(),
      themeColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor deve ser formato hexadecimal válido (ex: #FF0000)"),
      layout: z.string()
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    
    const hasAccess = await canAccessFeatureServer(userId, "custom_payment_page");
    if (!hasAccess) {
      throw new Error("Recurso exclusivo do plano Business.");
    }

    const { data: existing } = await supabaseAdmin
      .from("custom_payment_pages")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    let error;
    if (existing) {
      const { error: err } = await supabaseAdmin
        .from("custom_payment_pages")
        .update({
          company_name: data.companyName,
          logo_url: data.logoUrl,
          theme_color: data.themeColor,
          layout: data.layout,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);
      error = err;
    } else {
      const { error: err } = await supabaseAdmin
        .from("custom_payment_pages")
        .insert({
          user_id: userId,
          company_name: data.companyName,
          logo_url: data.logoUrl,
          theme_color: data.themeColor,
          layout: data.layout
        });
      error = err;
    }

    if (error) {
      console.error("[Save Custom Payment Page] DB Error:", error);
      throw new Error("Erro ao salvar personalização da página de pagamento.");
    }

    return { success: true };
  });

// --- MESSAGE TEMPLATE (Pro+) ---

/**
 * Saves the WhatsApp default message template.
 * Gated behind the custom_templates feature (Pro and Business plans).
 * Replaces the direct Supabase client update in dashboard.configuracoes.tsx.
 */
export const saveMessageTemplateServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      template: z.string().max(2000, "Template muito longo (máx. 2000 caracteres)"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Validate plan: custom_templates is a Pro feature
    const hasAccess = await canAccessFeatureServer(userId, "custom_templates");
    if (!hasAccess) {
      throw new Error("Templates de mensagem personalizados são exclusivos dos planos Pro e Business.");
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ default_message_template: data.template.trim() || null })
      .eq("user_id", userId);

    if (error) {
      console.error("[Save Message Template] DB Error:", error);
      throw new Error("Erro ao salvar template de mensagem.");
    }

    return { success: true };
  });

/**
 * Clears the WhatsApp default message template (resets to default).
 * Also gated behind custom_templates.
 */
export const clearMessageTemplateServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    const hasAccess = await canAccessFeatureServer(userId, "custom_templates");
    if (!hasAccess) {
      throw new Error("Templates de mensagem personalizados são exclusivos dos planos Pro e Business.");
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ default_message_template: null })
      .eq("user_id", userId);

    if (error) throw new Error("Erro ao limpar template de mensagem.");
    return { success: true };
  });

// --- EXPORT (Pro+) ---

/**
 * Server-side data export for charges — validates plan before returning data.
 * Fixes Critical #1: CSV export was entirely client-side with no server validation.
 */
export const exportChargesServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    // Validate plan: export_excel is a Pro feature
    const hasAccess = await canAccessFeatureServer(userId, "export_excel");
    if (!hasAccess) {
      throw new Error("Exportação de dados é exclusiva dos planos Pro e Business.");
    }

    // Fetch charges with client data (server-side, using admin client)
    const { data, error } = await supabaseAdmin
      .from("charges")
      .select(`
        id,
        amount,
        status,
        due_date,
        paid_at,
        created_at,
        users_clients (
          name,
          phone,
          email
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error("Erro ao buscar dados para exportação: " + error.message);
    return data || [];
  });
