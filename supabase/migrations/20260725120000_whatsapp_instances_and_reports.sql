-- =============================================================================
-- MIGRATION: MULTIPLE WHATSAPP INSTANCES & REPORTING SUPPORT
-- RecebifyPay — 2026-07-25
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Create whatsapp_instances table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.whatsapp_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  instance_name TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'WhatsApp Principal',
  phone_number TEXT,
  status TEXT NOT NULL DEFAULT 'disconnected', -- 'connected' | 'disconnected' | 'connecting'
  is_default BOOLEAN NOT NULL DEFAULT false,
  token TEXT, -- Stores QR code cache or session metadata
  connected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_instances ENABLE ROW LEVEL SECURITY;

-- Index for fast user_id lookups
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_user ON public.whatsapp_instances(user_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_default ON public.whatsapp_instances(user_id, is_default);

-- RLS Policies for whatsapp_instances
DROP POLICY IF EXISTS "whatsapp_instances_owner" ON public.whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_team_admin" ON public.whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_team_staff_select" ON public.whatsapp_instances;

CREATE POLICY "whatsapp_instances_owner"
  ON public.whatsapp_instances
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "whatsapp_instances_team_admin"
  ON public.whatsapp_instances
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

CREATE POLICY "whatsapp_instances_team_staff_select"
  ON public.whatsapp_instances
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Trigger: Enforce Plan limits on whatsapp_instances
-- Starter / Pro plans: Max 1 instance per user
-- Business plan: Unlimited / Multiple instances
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.enforce_whatsapp_instances_plan()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_plan text;
  instance_count integer;
BEGIN
  user_plan := public.get_user_plan(NEW.user_id);

  IF TG_OP = 'INSERT' THEN
    IF user_plan IN ('starter', 'free', 'pro') THEN
      SELECT COUNT(*) INTO instance_count
      FROM public.whatsapp_instances
      WHERE user_id = NEW.user_id;

      IF instance_count >= 1 THEN
        RAISE EXCEPTION 'plan_gate: Múltiplas conexões de WhatsApp são exclusivas do plano Business. Seu plano atual é: %', user_plan
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_whatsapp_instances_plan ON public.whatsapp_instances;
CREATE TRIGGER trg_enforce_whatsapp_instances_plan
  BEFORE INSERT ON public.whatsapp_instances
  FOR EACH ROW EXECUTE FUNCTION public.enforce_whatsapp_instances_plan();

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Add whatsapp_instance_id column to charges table
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.charges
  ADD COLUMN IF NOT EXISTS whatsapp_instance_id UUID REFERENCES public.whatsapp_instances(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_charges_whatsapp_instance ON public.charges(whatsapp_instance_id);

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
