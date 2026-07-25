import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { FEATURES, type FeatureName } from "./gating";

export async function canAccessFeatureServer(userId: string, featureName: FeatureName): Promise<boolean> {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("plan, created_at, trial_expiration_date")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !profile) return false;

  const plan = profile.plan || "starter";

  // Check if trial has expired for free/starter plans
  if (plan === "starter" || plan === "free") {
    const expDate = profile.trial_expiration_date
      ? new Date(profile.trial_expiration_date)
      : new Date(new Date(profile.created_at).getTime() + 15 * 24 * 60 * 60 * 1000);

    if (new Date() > expDate) {
      // SECURITY FIX: No feature (including connect_whatsapp) is allowed after trial expiry
      // without an active paid plan. This prevents permanently free WhatsApp connections.
      return false;
    }
    return FEATURES.FREE.includes(featureName as any);
  }

  // Pro plan
  if (plan === "pro") {
    return (
      FEATURES.FREE.includes(featureName as any) ||
      FEATURES.PRO.includes(featureName as any)
    );
  }

  // Business plan
  if (plan === "business") {
    return true;
  }

  return false;
}
