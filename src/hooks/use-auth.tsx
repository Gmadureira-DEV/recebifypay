import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type PlanType = "starter" | "pro" | "business";

type Profile = {
  display_name: string | null;
  email: string | null;
  plan: PlanType | null;
  business_name: string | null;
  phone: string | null;
  pix_key_type: string | null;
  pix_key_value: string | null;
  whatsapp_connected: boolean | null;
  onboarded: boolean | null;
  cancel_at_period_end: boolean | null;
  subscription_status: string | null;
  stripe_subscription_id: string | null;
  stripe_test_subscription_id: string | null;
  stripe_current_period_end: string | null;
} | null;

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (uid: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, email, plan, business_name, phone, pix_key_type, pix_key_value, whatsapp_connected, onboarded, cancel_at_period_end, subscription_status, stripe_subscription_id, stripe_test_subscription_id, stripe_current_period_end")
      .eq("user_id", uid)
      .maybeSingle();
    setProfile((data as Profile) ?? null);
  };

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, s) => {
      // CORREÇÃO Bug 2: limpa chaves de simulação do admin ao fazer novo login,
      // evitando que o dashboard exiba dados de outro usuário simulado anteriormente.
      if (_e === "SIGNED_IN" && typeof window !== "undefined") {
        localStorage.removeItem("admin_view_user_id");
        localStorage.removeItem("admin_view_user_name");
      }
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        setTimeout(() => loadProfile(s.user.id), 0);
      } else {
        setProfile(null);
      }
    });

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) loadProfile(s.user.id);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("admin_view_user_id");
      localStorage.removeItem("admin_view_user_name");
    }
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  return (
    <Ctx.Provider value={{ user, session, profile, loading, signOut, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
