import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { sendWhatsAppMessage } from "@/lib/server/whatsapp.server";

export const Route = createFileRoute("/api/whatsapp/send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return new Response(
            JSON.stringify({ error: "Unauthorized: No token provided" }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const token = authHeader.replace("Bearer ", "").trim();
        const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL!;
        const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY!;

        const supabase = createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        });

        const { data: userData, error: userError } = await supabase.auth.getUser(token);
        if (userError || !userData?.user) {
          return new Response(
            JSON.stringify({ error: "Unauthorized: Invalid token" }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        try {
          const body = await request.json();
          const { phone, message, clientId } = body;

          if (!phone || !message) {
            return new Response(
              JSON.stringify({ error: "Missing required fields: phone, message" }),
              {
                status: 400,
                headers: { "Content-Type": "application/json" }
              }
            );
          }

          const result = await sendWhatsAppMessage(userData.user.id, phone, message, clientId);
          if (!result.success) {
            return new Response(
              JSON.stringify({ error: result.error }),
              {
                status: 400,
                headers: { "Content-Type": "application/json" }
              }
            );
          }

          return new Response(
            JSON.stringify({ success: true, messageId: result.messageId }),
            {
              status: 200,
              headers: { "Content-Type": "application/json" }
            }
          );
        } catch (err: any) {
          return new Response(
            JSON.stringify({ error: err.message || "Internal server error" }),
            {
              status: 500,
              headers: { "Content-Type": "application/json" }
            }
          );
        }
      }
    }
  }
});
