import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const FEATURES = {
  FREE: [
    "connect_whatsapp",
    "create_client",
    "create_charge",
    "generate_pix",
    "receive_payments",
    "basic_dashboard",
  ],
  PRO: [
    "auto_billing_schedule",
    "custom_templates",
    "payment_history",
    "client_tags",
    "export_excel",
  ],
  BUSINESS: [
    "recurring_billing",
    "multiple_whatsapps",
    "team_system",
    "advanced_reports",
    "custom_payment_page",
  ],
} as const;

export type FeatureName =
  | typeof FEATURES.FREE[number]
  | typeof FEATURES.PRO[number]
  | typeof FEATURES.BUSINESS[number];

// Client-side quick helper
export function isTrialExpired(profile: { plan: string | null; created_at: string; trial_expiration_date: string | null } | null): boolean {
  if (!profile) return true;
  const plan = profile.plan || "starter";
  if (plan !== "starter" && plan !== "free") return false;

  const expDate = profile.trial_expiration_date
    ? new Date(profile.trial_expiration_date)
    : new Date(new Date(profile.created_at).getTime() + 15 * 24 * 60 * 60 * 1000);

  return new Date() > expDate;
}

export function canAccessFeatureClient(
  profile: { plan: string | null; created_at: string; trial_expiration_date: string | null } | null,
  featureName: FeatureName
): boolean {
  if (!profile) return false;
  
  const plan = profile.plan || "starter";
  
  // Free / Starter plan checks
  if (plan === "starter" || plan === "free") {
    // Allow WhatsApp connection regardless of trial expiration
    if (featureName === "connect_whatsapp") {
      return true;
    }
    if (isTrialExpired(profile)) {
      return false; // Trial expired for other features
    }
    return FEATURES.FREE.includes(featureName as any);
  }
  
  // Pro plan checks
  if (plan === "pro") {
    return (
      FEATURES.FREE.includes(featureName as any) ||
      FEATURES.PRO.includes(featureName as any)
    );
  }
  
  // Business plan checks
  if (plan === "business") {
    return true; // Business gets access to everything
  }
  
  return false;
}

// Server function for API / Server Function calls
export const checkFeatureAccessServerFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ feature: z.string() }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;
    const featureName = data.feature as FeatureName;
    const { canAccessFeatureServer } = await import("./gating.server");
    return await canAccessFeatureServer(userId, featureName);
  });
