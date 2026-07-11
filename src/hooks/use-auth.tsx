import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { resolveEffectiveUserId } from "@/lib/tenant";
import { useQueryClient } from "@tanstack/react-query";

export type PlanType = "starter" | "pro" | "business";

type Profile = {
  display_name: string | null;
  email: string | null;
  plan: PlanType | null;
  current_plan: string | null;
  business_name: string | null;
  business_type: string | null;
  clients_range: string | null;
  phone: string | null;
  pix_key_type: string | null;
  pix_key_value: string | null;
  whatsapp_connected: boolean | null;
  onboarded: boolean | null;
  onboarded_at: string | null;
  cancel_at_period_end: boolean | null;
  subscription_status: string | null;
  stripe_subscription_id: string | null;
  stripe_test_subscription_id: string | null;
  stripe_current_period_end: string | null;
  company_name: string | null;
  pix_key: string | null;
  whatsapp_instance_name: string | null;
  default_message_template: string | null;
  created_at: string;
  updated_at: string | null;
  trial_expiration_date: string | null;
  client_count: string | null;
} | null;

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile;
  plan: PlanType;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const loadProfile = useCallback(async (uid: string, isRetry = false): Promise<Profile | null> => {
    console.log("[Auth DEBUG] loadProfile started for uid:", uid);
    
    // Warm up the effective user simulation cache asynchronously
    resolveEffectiveUserId(uid).catch((err) => {
      console.error("[Auth DEBUG] Failed to warm up simulation cache", err);
    });

    // 1. Fetch user roles from database to verify admin status
    console.log("[Auth DEBUG] Fetching user_roles...");
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", uid)
      .eq("role", "admin")
      .maybeSingle();

    console.log("[Auth DEBUG] user_roles result:", roleData, "Error:", roleError);
    setIsAdmin(!!roleData);

    // 2. Fetch profiles with all columns
    console.log("[Auth DEBUG] Fetching profiles...");
    let { data, error } = await supabase
      .from("profiles")
      .select("display_name, email, plan, current_plan, business_name, business_type, clients_range, phone, pix_key_type, pix_key_value, whatsapp_connected, onboarded, onboarded_at, cancel_at_period_end, subscription_status, stripe_subscription_id, stripe_test_subscription_id, stripe_current_period_end, company_name, pix_key, whatsapp_instance_name, default_message_template, created_at, updated_at, trial_expiration_date, client_count")
      .eq("user_id", uid)
      .maybeSingle();

    console.log("[Auth DEBUG] profiles result:", data ? "Profile found" : "No profile", "Error:", error);

    // Fallback logic has been removed to prevent infinite loops of auth events

    let updatedProfile = data;

    // 3. Auto-insert profile if still missing (helps avoid trigger replication delays on new signups)
    if (!updatedProfile) {
      console.log("[Auth DEBUG] Profile missing, executing fallback/auto-insert check...");
      const { data: { session: activeSession } } = await supabase.auth.getSession();
      const currentUser = activeSession?.user;
      if (currentUser && currentUser.id === uid) {
        const fallbackName = currentUser.user_metadata?.display_name || currentUser.user_metadata?.name || currentUser.email?.split("@")[0] || null;
        console.log("[Auth DEBUG] Auto-inserting missing profile...");
        const { data: newProfile, error: insError } = await supabase
          .from("profiles")
          .insert({
            user_id: uid,
            email: currentUser.email ?? null,
            display_name: fallbackName,
            plan: "starter"
          } as never)
          .select("display_name, email, plan, current_plan, business_name, business_type, clients_range, phone, pix_key_type, pix_key_value, whatsapp_connected, onboarded, onboarded_at, cancel_at_period_end, subscription_status, stripe_subscription_id, stripe_test_subscription_id, stripe_current_period_end, company_name, pix_key, whatsapp_instance_name, default_message_template, created_at, updated_at, trial_expiration_date, client_count")
          .maybeSingle();
        console.log("[Auth DEBUG] Auto-insert result:", newProfile ? "Success" : "Failed", "Error:", insError);
        if (!insError && newProfile) {
          updatedProfile = newProfile;
        }
      }
    }

    // 4. Update pending signup plan in localStorage if applicable
    if (typeof window !== "undefined" && updatedProfile) {
      const pendingPlan = localStorage.getItem("pending_signup_plan");
      if (pendingPlan && updatedProfile.plan !== pendingPlan) {
        console.log("[Auth DEBUG] Updating pending signup plan...");
        const { data: newData } = await supabase
          .from("profiles")
          .update({ plan: pendingPlan } as never)
          .eq("user_id", uid)
          .select("display_name, email, plan, current_plan, business_name, business_type, clients_range, phone, pix_key_type, pix_key_value, whatsapp_connected, onboarded, onboarded_at, cancel_at_period_end, subscription_status, stripe_subscription_id, stripe_test_subscription_id, stripe_current_period_end, company_name, pix_key, whatsapp_instance_name, default_message_template, created_at, updated_at, trial_expiration_date, client_count")
          .maybeSingle();
        if (newData) {
          updatedProfile = newData;
        }
        localStorage.removeItem("pending_signup_plan");
      } else if (pendingPlan) {
        localStorage.removeItem("pending_signup_plan");
      }
    }

    console.log("[Auth DEBUG] loadProfile completed successfully");
    setProfile((updatedProfile as Profile) ?? null);
    return updatedProfile as Profile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) return await loadProfile(user.id);
    return null;
  }, [user, loadProfile]);

  const profileRef = useRef<Profile>(null);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Track whether the initial session load has completed to prevent
  // onAuthStateChange from re-toggling loading state and causing race conditions
  const initialLoadDoneRef = useRef(false);
  // Track the user ID that was already loaded by getSession to avoid duplicate loadProfile calls
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    console.log("[Auth] AuthProvider mounted");
    return () => {
      console.log("[Auth] AuthProvider unmounted");
    };
  }, []);

  useEffect(() => {
    let active = true;
    initialLoadDoneRef.current = false;
    loadedUserIdRef.current = null;

    // Load initial session
    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!active) return;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        try {
          await loadProfile(s.user.id);
          loadedUserIdRef.current = s.user.id;
        } catch (err) {
          console.error("Initial load profile error:", err);
        }
      }
      if (active) {
        setLoading(false);
        initialLoadDoneRef.current = true;
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (!active) return;

      console.log(`[Auth] Event: ${event}, User: ${s?.user?.email}`);

      // Skip INITIAL_SESSION — getSession() already handles the initial load.
      // This prevents the double-load race condition that causes infinite "Carregando..."
      if (event === "INITIAL_SESSION") {
        return;
      }

      // On SIGNED_OUT, clear everything
      if (event === "SIGNED_OUT") {
        if (typeof window !== "undefined") {
          localStorage.removeItem("admin_view_user_id");
          localStorage.removeItem("admin_view_user_name");
        }
        queryClient.clear();
        setSession(null);
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        loadedUserIdRef.current = null;
        setLoading(false);
        return;
      }

      // For SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED: clear simulation caches
      if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && typeof window !== "undefined") {
        localStorage.removeItem("admin_view_user_id");
        localStorage.removeItem("admin_view_user_name");
      }

      setSession(s);
      setUser(s?.user ?? null);

      if (s?.user) {
        const isSameUser = loadedUserIdRef.current === s.user.id;

        if (isSameUser) {
          // If it is the same user, reload the profile silently in the background.
          // This avoids putting the app back into the "Carregando..." state on routine events or token refreshes.
          try {
            await loadProfile(s.user.id);
          } catch (err) {
            console.error("Auth change load profile error (background):", err);
          }
          return;
        }

        // For genuinely new auth events (new user session), do a full blocking reload
        setLoading(true);
        queryClient.clear();
        try {
          await loadProfile(s.user.id);
          loadedUserIdRef.current = s.user.id;
        } catch (err) {
          console.error("Auth change load profile error:", err);
        } finally {
          if (active) setLoading(false);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient]);

  const refreshProfileRef = useRef(refreshProfile);
  useEffect(() => {
    refreshProfileRef.current = refreshProfile;
  }, [refreshProfile]);

  // Realtime subscription to profiles table for the current user
  useEffect(() => {
    if (!user?.id) return;

    let debounceTimer: any;
    console.log("[Auth] Setting up profile Realtime sync for user:", user.id);

    const channel = supabase
      .channel(`profile-sync-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newUpdatedAt = payload.new?.updated_at;
          const currentUpdatedAt = profileRef.current?.updated_at;

          // Deduplicate by updated_at timestamp
          if (newUpdatedAt && currentUpdatedAt && newUpdatedAt === currentUpdatedAt) {
            return;
          }

          // Debounce profile refresh to avoid hitting rate limits on rapid updates
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            console.log("[Auth] Profile update detected in database. Refreshing...", payload.new);
            refreshProfileRef.current();
          }, 300);
        }
      )
      .subscribe((status) => {
        console.log(`[Auth] Realtime channel status for user ${user.id}:`, status);
      });

    return () => {
      console.log("[Auth] Cleaning up profile Realtime sync for user:", user.id);
      clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const signOut = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("admin_view_user_id");
      localStorage.removeItem("admin_view_user_name");
    }
    queryClient.clear();
    await supabase.auth.signOut();
  };

  const plan: PlanType = (profile?.plan as PlanType) ?? "starter";

  return (
    <Ctx.Provider value={{ user, session, profile, plan, isAdmin, loading, signOut, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
