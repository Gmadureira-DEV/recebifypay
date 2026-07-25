-- =============================================================================
-- SECURITY HARDENING MIGRATION
-- RecebifyPay — 2026-07-25
-- =============================================================================
-- Goals:
--   1. Enforce plan checks at DB level for tags (Pro+) and recurring (Business)
--   2. Granular RLS for team members: Admin vs Staff permissions
--   3. Fix WhatsApp trial bypass (handled in application layer, no DB change needed)
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. HELPER: get plan for a user_id (SECURITY DEFINER avoids RLS loops)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_user_plan(_user_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(plan, 'starter') FROM public.profiles WHERE user_id = _user_id;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. TRIGGER: Enforce Pro/Business plan on tags INSERT/UPDATE
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.enforce_plan_on_tags()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_plan text;
BEGIN
  -- Use the row's user_id (INSERT) or existing user_id (UPDATE)
  user_plan := public.get_user_plan(NEW.user_id);

  IF user_plan NOT IN ('pro', 'business') THEN
    RAISE EXCEPTION 'plan_gate: Tags são exclusivas dos planos Pro e Business. Seu plano atual é: %', user_plan
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_plan_on_tags ON public.tags;
CREATE TRIGGER trg_enforce_plan_on_tags
  BEFORE INSERT OR UPDATE ON public.tags
  FOR EACH ROW EXECUTE FUNCTION public.enforce_plan_on_tags();

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. TRIGGER: Enforce Business plan on recurring_templates INSERT/UPDATE
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.enforce_plan_on_recurring()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_plan text;
BEGIN
  user_plan := public.get_user_plan(NEW.user_id);

  IF user_plan <> 'business' THEN
    RAISE EXCEPTION 'plan_gate: Cobranças recorrentes são exclusivas do plano Business. Seu plano atual é: %', user_plan
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_plan_on_recurring ON public.recurring_templates;
CREATE TRIGGER trg_enforce_plan_on_recurring
  BEFORE INSERT OR UPDATE ON public.recurring_templates
  FOR EACH ROW EXECUTE FUNCTION public.enforce_plan_on_recurring();

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. GRANULAR RLS FOR TEAM MEMBERS (Admin vs Staff)
-- ─────────────────────────────────────────────────────────────────────────────
-- Replace the broad "FOR ALL" team policies with role-specific ones.
-- OWNER: all via existing user_id = auth.uid() policy (untouched).
-- ADMIN: SELECT + INSERT + UPDATE + DELETE on client data.
-- STAFF: SELECT only + INSERT of confirmed payments (no delete, no config).

-- Helper: check if caller is admin of the owner
CREATE OR REPLACE FUNCTION public.is_team_admin(_owner_id uuid, _member_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE owner_id = _owner_id
      AND member_id = _member_id
      AND role = 'admin'
  );
$$;

-- Helper: check if caller is staff of the owner
CREATE OR REPLACE FUNCTION public.is_team_staff(_owner_id uuid, _member_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE owner_id = _owner_id
      AND member_id = _member_id
      AND role = 'staff'
  );
$$;

-- ── users_clients ──────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "users_clients_team" ON public.users_clients;

-- Admin: full access to owner's clients
CREATE POLICY "users_clients_team_admin"
  ON public.users_clients
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

-- Staff: read-only access to owner's clients
CREATE POLICY "users_clients_team_staff_select"
  ON public.users_clients
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

-- ── charges ───────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "charges_team" ON public.charges;

-- Admin: full access
CREATE POLICY "charges_team_admin"
  ON public.charges
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

-- Staff: read + can update status to paid (registrar pagamento), no delete, no insert
CREATE POLICY "charges_team_staff_select"
  ON public.charges
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

CREATE POLICY "charges_team_staff_update_payment"
  ON public.charges
  FOR UPDATE
  USING (public.is_team_staff(user_id, auth.uid()))
  WITH CHECK (public.is_team_staff(user_id, auth.uid()));

-- ── company_settings ──────────────────────────────────────────────────────
DROP POLICY IF EXISTS "company_settings_team" ON public.company_settings;

-- Admin: full access (can edit company settings)
CREATE POLICY "company_settings_team_admin"
  ON public.company_settings
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

-- Staff: read-only (no changes to company config)
CREATE POLICY "company_settings_team_staff_select"
  ON public.company_settings
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

-- ── whatsapp_connections ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "whatsapp_connections_team" ON public.whatsapp_connections;

-- Admin: full access (can reconnect WhatsApp)
CREATE POLICY "whatsapp_connections_team_admin"
  ON public.whatsapp_connections
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

-- Staff: read-only (can see connection status, cannot change)
CREATE POLICY "whatsapp_connections_team_staff_select"
  ON public.whatsapp_connections
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

-- ── whatsapp_message_logs ─────────────────────────────────────────────────
DROP POLICY IF EXISTS "whatsapp_message_logs_team" ON public.whatsapp_message_logs;

-- Admin: full access
CREATE POLICY "whatsapp_message_logs_team_admin"
  ON public.whatsapp_message_logs
  FOR ALL
  USING (public.is_team_admin(user_id, auth.uid()))
  WITH CHECK (public.is_team_admin(user_id, auth.uid()));

-- Staff: read-only
CREATE POLICY "whatsapp_message_logs_team_staff_select"
  ON public.whatsapp_message_logs
  FOR SELECT
  USING (public.is_team_staff(user_id, auth.uid()));

-- ── tags: Staff cannot manage tags (Pro feature tied to owner) ────────────
-- The existing "tags_owner" policy covers owner.
-- Team members should NOT create tags (plan-gated by owner's plan).
-- We intentionally do NOT add team policies for tags — only owner uses tags.
-- The DB trigger will block any attempt regardless.

-- ── recurring_templates: Same — owner only, protected by trigger ──────────
-- No team policy for recurring_templates intentionally.

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. PROTECT receipt_settings: Only Business plan can read/write
-- ─────────────────────────────────────────────────────────────────────────────
-- Ensure RLS is enabled (should already be from earlier migration)
ALTER TABLE public.receipt_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "receipt_settings_owner" ON public.receipt_settings;
DROP POLICY IF EXISTS "receipt_settings_business_select" ON public.receipt_settings;
DROP POLICY IF EXISTS "receipt_settings_business_write" ON public.receipt_settings;

-- Only business plan users can read their own receipt settings
CREATE POLICY "receipt_settings_business_select"
  ON public.receipt_settings
  FOR SELECT
  USING (
    auth.uid() = user_id
    AND public.get_user_plan(auth.uid()) = 'business'
  );

-- Only business plan users can write receipt settings
CREATE POLICY "receipt_settings_business_write"
  ON public.receipt_settings
  FOR ALL
  USING (
    auth.uid() = user_id
    AND public.get_user_plan(auth.uid()) = 'business'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.get_user_plan(auth.uid()) = 'business'
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. PROTECT custom_payment_pages: Only Business plan can write
-- ─────────────────────────────────────────────────────────────────────────────
-- Public SELECT is intentional (pages are public for payers).
-- Write must be restricted to Business.
DROP POLICY IF EXISTS "custom_payment_pages_owner" ON public.custom_payment_pages;

CREATE POLICY "custom_payment_pages_business_write"
  ON public.custom_payment_pages
  FOR ALL
  USING (
    auth.uid() = user_id
    AND public.get_user_plan(auth.uid()) = 'business'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.get_user_plan(auth.uid()) = 'business'
  );

-- Admin team members can also write custom payment page (business plan of owner)
CREATE POLICY "custom_payment_pages_team_admin"
  ON public.custom_payment_pages
  FOR ALL
  USING (
    public.is_team_admin(user_id, auth.uid())
    AND public.get_user_plan(user_id) = 'business'
  )
  WITH CHECK (
    public.is_team_admin(user_id, auth.uid())
    AND public.get_user_plan(user_id) = 'business'
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- END OF MIGRATION
-- =============================================================================
