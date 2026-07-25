/**
 * recurring.ts — Server Functions seguras para Cobranças Recorrentes
 *
 * SECURITY: Todas as operações validam:
 *   1. Autenticação (requireSupabaseAuth middleware)
 *   2. Plano Business (recurring_billing feature)
 *   3. Ownership dos dados
 *
 * O banco também tem um trigger adicional (trg_enforce_plan_on_recurring).
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "./gating.server";

// ─────────────────────────────────────────────────────────────────────────────
// LIST — retorna os templates do usuário autenticado
// ─────────────────────────────────────────────────────────────────────────────
export const listRecurringServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      // Return empty — no data exposed to non-Business
      return {} as Record<string, { amount: number; due_day: number; status: string; id: string }>;
    }

    const { data, error } = await supabaseAdmin
      .from("recurring_templates")
      .select("id, client_id, amount, due_day, status")
      .eq("user_id", userId);

    if (error) throw new Error("Erro ao listar recorrências: " + error.message);

    const recurMap: Record<string, { id: string; amount: number; due_day: number; status: string }> = {};
    if (data) {
      data.forEach((item: any) => {
        if (item.client_id) {
          recurMap[item.client_id] = {
            id: item.id,
            amount: item.amount,
            due_day: item.due_day,
            status: item.status,
          };
        }
      });
    }
    return recurMap;
  });

// ─────────────────────────────────────────────────────────────────────────────
// CREATE — cria um template recorrente para um cliente
// ─────────────────────────────────────────────────────────────────────────────
export const createRecurringServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      clientId: z.string().uuid("clientId deve ser UUID válido"),
      amount: z.number().positive("Valor deve ser positivo"),
      dueDay: z.number().int().min(1).max(31, "Dia deve ser entre 1 e 31"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Plan check
    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
    }

    // 2. Verify client ownership
    const { data: clientCheck } = await supabaseAdmin
      .from("users_clients")
      .select("id")
      .eq("id", data.clientId)
      .eq("user_id", userId)
      .maybeSingle();

    if (!clientCheck) {
      throw new Error("Cliente não encontrado ou acesso negado.");
    }

    // 3. Insert (DB trigger provides additional protection)
    const { data: result, error } = await supabaseAdmin
      .from("recurring_templates")
      .insert({
        user_id: userId,
        client_id: data.clientId,
        amount: data.amount,
        due_day: data.dueDay,
        status: "active",
      })
      .select("id")
      .single();

    if (error) {
      if (error.message.includes("plan_gate")) {
        throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
      }
      throw new Error("Erro ao criar cobrança recorrente: " + error.message);
    }

    return { success: true, id: result.id };
  });

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE — atualiza um template existente
// ─────────────────────────────────────────────────────────────────────────────
export const updateRecurringServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      recurringId: z.string().uuid("recurringId deve ser UUID válido"),
      amount: z.number().positive("Valor deve ser positivo"),
      dueDay: z.number().int().min(1).max(31),
      status: z.enum(["active", "paused"]).optional(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Plan check
    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
    }

    // 2. Verify ownership of the recurring template
    const { data: templateCheck } = await supabaseAdmin
      .from("recurring_templates")
      .select("id")
      .eq("id", data.recurringId)
      .eq("user_id", userId)
      .maybeSingle();

    if (!templateCheck) {
      throw new Error("Template de recorrência não encontrado ou acesso negado.");
    }

    // 3. Update
    const { error } = await supabaseAdmin
      .from("recurring_templates")
      .update({
        amount: data.amount,
        due_day: data.dueDay,
        status: data.status || "active",
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.recurringId)
      .eq("user_id", userId);

    if (error) {
      if (error.message.includes("plan_gate")) {
        throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
      }
      throw new Error("Erro ao atualizar recorrência: " + error.message);
    }

    return { success: true };
  });

// ─────────────────────────────────────────────────────────────────────────────
// UPSERT BY CLIENT — cria ou atualiza baseado no clientId (usado no formulário)
// ─────────────────────────────────────────────────────────────────────────────
export const upsertRecurringByClientServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      clientId: z.string().uuid(),
      amount: z.number().positive(),
      dueDay: z.number().int().min(1).max(31),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Plan check
    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
    }

    // 2. Verify client ownership
    const { data: clientCheck } = await supabaseAdmin
      .from("users_clients")
      .select("id")
      .eq("id", data.clientId)
      .eq("user_id", userId)
      .maybeSingle();

    if (!clientCheck) {
      throw new Error("Cliente não encontrado ou acesso negado.");
    }

    // 3. Find existing template for this client
    const { data: existing } = await supabaseAdmin
      .from("recurring_templates")
      .select("id")
      .eq("client_id", data.clientId)
      .eq("user_id", userId)
      .maybeSingle();

    let error;
    if (existing) {
      const { error: updateErr } = await supabaseAdmin
        .from("recurring_templates")
        .update({
          amount: data.amount,
          due_day: data.dueDay,
          status: "active",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .eq("user_id", userId);
      error = updateErr;
    } else {
      const { error: insertErr } = await supabaseAdmin
        .from("recurring_templates")
        .insert({
          user_id: userId,
          client_id: data.clientId,
          amount: data.amount,
          due_day: data.dueDay,
          status: "active",
        });
      error = insertErr;
    }

    if (error) {
      if (error.message.includes("plan_gate")) {
        throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
      }
      throw new Error("Erro ao salvar recorrência: " + error.message);
    }

    return { success: true };
  });

// ─────────────────────────────────────────────────────────────────────────────
// DELETE BY CLIENT — remove o template de um cliente
// ─────────────────────────────────────────────────────────────────────────────
export const deleteRecurringByClientServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      clientId: z.string().uuid(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Plan check
    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
    }

    // 2. Delete (ownership guaranteed by user_id filter)
    const { error } = await supabaseAdmin
      .from("recurring_templates")
      .delete()
      .eq("client_id", data.clientId)
      .eq("user_id", userId);

    if (error) throw new Error("Erro ao remover recorrência: " + error.message);
    return { success: true };
  });

// ─────────────────────────────────────────────────────────────────────────────
// DELETE — remove um template pelo ID
// ─────────────────────────────────────────────────────────────────────────────
export const deleteRecurringServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      recurringId: z.string().uuid(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Plan check
    const hasAccess = await canAccessFeatureServer(userId, "recurring_billing");
    if (!hasAccess) {
      throw new Error("Cobranças recorrentes são exclusivas do plano Business.");
    }

    // 2. Delete (ownership guaranteed by user_id filter)
    const { error } = await supabaseAdmin
      .from("recurring_templates")
      .delete()
      .eq("id", data.recurringId)
      .eq("user_id", userId);

    if (error) throw new Error("Erro ao remover recorrência: " + error.message);
    return { success: true };
  });
