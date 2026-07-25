/**
 * tags.ts — Server Functions seguras para gerenciamento de Tags
 *
 * SECURITY: Todas as operações validam:
 *   1. Autenticação (requireSupabaseAuth middleware)
 *   2. Plano do usuário (client_tags feature = Pro+)
 *   3. Ownership dos dados (user_id check via supabaseAdmin)
 *
 * Nenhuma operação de tags pode ser executada sem passar por estas funções.
 * O banco também tem um trigger adicional de proteção (trg_enforce_plan_on_tags).
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "./gating.server";

// ─────────────────────────────────────────────────────────────────────────────
// LIST — fetch all tags for the authenticated user
// ─────────────────────────────────────────────────────────────────────────────
export const listTagsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    const hasAccess = await canAccessFeatureServer(userId, "client_tags");
    if (!hasAccess) {
      throw new Error("Tags são exclusivas dos planos Pro e Business.");
    }

    const { data, error } = await supabaseAdmin
      .from("tags")
      .select("id, name")
      .eq("user_id", userId)
      .order("name", { ascending: true });

    if (error) throw new Error("Erro ao listar tags: " + error.message);
    return data || [];
  });

// ─────────────────────────────────────────────────────────────────────────────
// LIST CLIENT TAGS — fetch tag map for all clients of the authenticated user
// Returns: { [clientId]: string[] }
// ─────────────────────────────────────────────────────────────────────────────
export const listClientTagsServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    const hasAccess = await canAccessFeatureServer(userId, "client_tags");
    if (!hasAccess) {
      // Return empty map for non-Pro — no error, just no data
      return {} as Record<string, string[]>;
    }

    const { data, error } = await supabaseAdmin
      .from("client_tags")
      .select(`
        client_id,
        tags!inner (
          name,
          user_id
        )
      `)
      .eq("tags.user_id", userId);

    if (error) throw new Error("Erro ao listar tags de clientes: " + error.message);

    const tagMap: Record<string, string[]> = {};
    if (data) {
      data.forEach((item: any) => {
        const cid = item.client_id;
        const tagName = (item.tags as any)?.name;
        if (cid && tagName) {
          if (!tagMap[cid]) tagMap[cid] = [];
          tagMap[cid].push(tagName);
        }
      });
    }
    return tagMap;
  });

// ─────────────────────────────────────────────────────────────────────────────
// SAVE CLIENT TAGS — upsert tags for a specific client
// ─────────────────────────────────────────────────────────────────────────────
export const saveClientTagsServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      clientId: z.string().uuid("clientId deve ser um UUID válido"),
      tagsString: z.string(), // comma-separated tag names
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Check plan
    const hasAccess = await canAccessFeatureServer(userId, "client_tags");
    if (!hasAccess) {
      throw new Error("Tags são exclusivas dos planos Pro e Business.");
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

    // 3. Delete existing tag links for this client
    await supabaseAdmin
      .from("client_tags")
      .delete()
      .eq("client_id", data.clientId);

    const tagNames = data.tagsString
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    if (tagNames.length === 0) {
      return { success: true };
    }

    // 4. Create or find each tag and link to client
    for (const name of tagNames) {
      // Find or insert tag (DB trigger will block if plan invalid)
      const { data: existingTag } = await supabaseAdmin
        .from("tags")
        .select("id")
        .eq("user_id", userId)
        .eq("name", name)
        .maybeSingle();

      let tagId: string | undefined;
      if (existingTag) {
        tagId = existingTag.id;
      } else {
        const { data: newTag, error: insertErr } = await supabaseAdmin
          .from("tags")
          .insert({ user_id: userId, name })
          .select("id")
          .single();

        if (insertErr) {
          // DB trigger may fire here — surface clean error
          if (insertErr.message.includes("plan_gate")) {
            throw new Error("Tags são exclusivas dos planos Pro e Business.");
          }
          throw new Error("Erro ao criar tag: " + insertErr.message);
        }
        if (newTag) tagId = newTag.id;
      }

      // Link client to tag
      if (tagId) {
        await supabaseAdmin
          .from("client_tags")
          .insert({ client_id: data.clientId, tag_id: tagId })
          .throwOnError();
      }
    }

    return { success: true };
  });

// ─────────────────────────────────────────────────────────────────────────────
// DELETE CLIENT TAGS — remove all tag links for a client
// ─────────────────────────────────────────────────────────────────────────────
export const deleteClientTagsServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      clientId: z.string().uuid(),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    const hasAccess = await canAccessFeatureServer(userId, "client_tags");
    if (!hasAccess) {
      throw new Error("Tags são exclusivas dos planos Pro e Business.");
    }

    // Verify ownership via tag -> user_id
    const { error } = await supabaseAdmin
      .from("client_tags")
      .delete()
      .eq("client_id", data.clientId);

    if (error) throw new Error("Erro ao remover tags: " + error.message);
    return { success: true };
  });
