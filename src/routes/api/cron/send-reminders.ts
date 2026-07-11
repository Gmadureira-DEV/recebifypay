import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "@/lib/gating.server";
import { sendWhatsAppMessage } from "@/lib/server/whatsapp.server";

export const Route = createFileRoute("/api/cron/send-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // --- 1. Authorization Check ---
        const authHeader = request.headers.get("authorization");
        let token = "";
        if (authHeader?.startsWith("Bearer ")) {
          token = authHeader.replace("Bearer ", "").trim();
        } else {
          // Fallback to query param for easier testing
          const url = new URL(request.url);
          token = url.searchParams.get("secret") || "";
        }

        const expectedSecret = process.env.CRON_SECRET || "local-cron-secret";
        if (token !== expectedSecret) {
          return new Response(
            JSON.stringify({ error: "Unauthorized: Invalid secret token" }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        // --- 2. Idempotency Lock ---
        const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        const lockId = `send-reminders-${todayStr}`;

        const { error: lockErr } = await supabaseAdmin
          .from("cron_locks")
          .insert({ id: lockId });

        if (lockErr) {
          // If unique constraint violation (code 23505), it already ran today
          if (lockErr.code === "23505") {
            return new Response(
              JSON.stringify({ success: true, message: "Already executed today." }),
              {
                status: 200,
                headers: { "Content-Type": "application/json" }
              }
            );
          }
          return new Response(
            JSON.stringify({ error: `Lock error: ${lockErr.message}` }),
            {
              status: 500,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const report: {
          recurringGenerated: number;
          remindersSent: number;
          errors: string[];
        } = {
          recurringGenerated: 0,
          remindersSent: 0,
          errors: []
        };

        try {
          // --- 2.5. Atualização Global de Cobranças Atrasadas ---
          const { error: overdueErr } = await supabaseAdmin
            .from("charges")
            .update({ status: "overdue" })
            .lt("due_date", todayStr)
            .neq("status", "paid")
            .neq("status", "canceled")
            .neq("status", "cancelled")
            .neq("status", "overdue");

          if (overdueErr) {
            report.errors.push(`Erro ao atualizar cobranças vencidas em lote: ${overdueErr.message}`);
          }

          // --- 3. Geração Recorrente (Business Feature) ---
          const { data: templates, error: tempErr } = await supabaseAdmin
            .from("recurring_templates")
            .select("id, user_id, client_id, amount, due_day, last_generated_month")
            .eq("status", "active");

          if (tempErr) {
            report.errors.push(`Templates fetch error: ${tempErr.message}`);
          } else if (templates) {
            const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
            const todayDate = new Date();
            const currentYear = todayDate.getFullYear();
            const currentMonthNum = todayDate.getMonth();
            const dayOfMonth = todayDate.getDate();

            // Calculate days in the current month to handle clamping (e.g. Feb 30th)
            const daysInMonth = new Date(currentYear, currentMonthNum + 1, 0).getDate();
            const isLastDay = dayOfMonth === daysInMonth;

            for (const temp of templates) {
              try {
                // Check if user is business tier (recurring_billing)
                const hasBusinessAccess = await canAccessFeatureServer(temp.user_id, "recurring_billing");
                if (!hasBusinessAccess) continue;

                // Skip if already generated this month
                if (temp.last_generated_month === currentMonth) continue;

                // Check if due day matches today (clamped if template due_day exceeds month days)
                const shouldGenerateToday = (dayOfMonth === temp.due_day) || (isLastDay && temp.due_day > daysInMonth);

                if (shouldGenerateToday) {
                  const dueDayClamped = Math.min(temp.due_day, daysInMonth);
                  const dueDayStr = String(dueDayClamped).padStart(2, "0");
                  const dueMonthStr = String(currentMonthNum + 1).padStart(2, "0");
                  const dueDateStr = `${currentYear}-${dueMonthStr}-${dueDayStr}`;

                  // Generate charge
                  const { error: chargeErr } = await supabaseAdmin
                    .from("charges")
                    .insert({
                      user_id: temp.user_id,
                      client_id: temp.client_id,
                      amount: temp.amount,
                      status: "pending",
                      due_date: dueDateStr
                    });

                  if (chargeErr) {
                    report.errors.push(`Template ${temp.id} charge generation failed: ${chargeErr.message}`);
                  } else {
                    // Update template last_generated_month
                    await supabaseAdmin
                      .from("recurring_templates")
                      .update({ last_generated_month: currentMonth })
                      .eq("id", temp.id);

                    report.recurringGenerated++;
                  }
                }
              } catch (err: any) {
                report.errors.push(`Template ${temp.id} processing exception: ${err.message}`);
              }
            }
          }

          // --- 4. Disparo de Lembretes Automáticos (Pro Feature) ---
          const formatDateOffset = (offsetDays: number) => {
            const d = new Date();
            d.setDate(d.getDate() + offsetDays);
            return d.toISOString().slice(0, 10);
          };

          const date7dBefore = formatDateOffset(7);
          const date1dBefore = formatDateOffset(1);
          const dateToday = formatDateOffset(0);
          const date3dOverdue = formatDateOffset(-3);

          const targetDates = [date7dBefore, date1dBefore, dateToday, date3dOverdue];

          const { data: charges, error: chargesErr } = await supabaseAdmin
            .from("charges")
            .select(`
              id,
              user_id,
              client_id,
              amount,
              due_date,
              status,
              users_clients (
                id,
                name,
                phone
              )
            `)
            .in("due_date", targetDates)
            .neq("status", "paid")
            .neq("status", "cancelled")
            .neq("status", "canceled");

          if (chargesErr) {
            report.errors.push(`Charges fetch error: ${chargesErr.message}`);
          } else if (charges) {
            for (const charge of charges) {
              try {
                // Check if user is pro/business tier (auto_billing_schedule)
                const hasProAccess = await canAccessFeatureServer(charge.user_id, "auto_billing_schedule");
                if (!hasProAccess) continue;

                // Determine reminder type
                let reminderType: "7d_before" | "1d_before" | "due_date" | "3d_overdue" | null = null;
                if (charge.due_date === date7dBefore) reminderType = "7d_before";
                else if (charge.due_date === date1dBefore) reminderType = "1d_before";
                else if (charge.due_date === dateToday) reminderType = "due_date";
                else if (charge.due_date === date3dOverdue) reminderType = "3d_overdue";

                if (!reminderType) continue;

                // Check if already sent
                const { data: existingLog } = await supabaseAdmin
                  .from("charge_reminder_logs")
                  .select("id")
                  .eq("charge_id", charge.id)
                  .eq("reminder_type", reminderType)
                  .maybeSingle();

                if (existingLog) continue;

                // Send WhatsApp
                const phone = (charge.users_clients as any)?.phone;
                if (!phone) continue;

                const result = await sendWhatsAppMessage(
                  charge.user_id,
                  phone,
                  "", // triggers automatic template compilation
                  charge.client_id || undefined,
                  charge.id
                );

                if (result.success) {
                  // Log reminder successfully sent
                  await supabaseAdmin
                    .from("charge_reminder_logs")
                    .insert({
                      charge_id: charge.id,
                      reminder_type: reminderType
                    });

                  report.remindersSent++;
                } else {
                  report.errors.push(`Charge ${charge.id} reminder failed: ${result.error}`);
                }
              } catch (err: any) {
                report.errors.push(`Charge ${charge.id} reminder exception: ${err.message}`);
              }
            }
          }

          return new Response(
            JSON.stringify({
              success: true,
              lockId,
              report
            }),
            {
              status: 200,
              headers: { "Content-Type": "application/json" }
            }
          );
        } catch (err: any) {
          // In case of general failure, remove the lock so it can be retried
          await supabaseAdmin.from("cron_locks").delete().eq("id", lockId);

          return new Response(
            JSON.stringify({ error: err.message || "Internal Server Error" }),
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
