-- 1. Alter profiles table to add trial_expiration_date
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS trial_expiration_date TIMESTAMP WITH TIME ZONE;

-- 2. Populate trial_expiration_date for existing users (15 days after creation)
UPDATE public.profiles
SET trial_expiration_date = created_at + INTERVAL '15 days'
WHERE trial_expiration_date IS NULL;

-- 3. Update handle_new_user function to set trial_expiration_date deterministically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, email, plan, trial_expiration_date)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'plan', ''), 'starter'),
    (NEW.created_at + INTERVAL '15 days')
  );
  RETURN NEW;
END;
$$;

-- 4. Create cron_locks table
CREATE TABLE IF NOT EXISTS public.cron_locks (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.cron_locks ENABLE ROW LEVEL SECURITY;

-- 5. Create team_members table
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(owner_id, member_id)
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 6. Create helper functions for team member RLS checks
CREATE OR REPLACE FUNCTION public.is_team_member(_owner_id uuid, _member_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE owner_id = _owner_id AND member_id = _member_id
  );
$$;

CREATE OR REPLACE FUNCTION public.get_member_role(_owner_id uuid, _member_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM public.team_members
  WHERE owner_id = _owner_id AND member_id = _member_id;
$$;

-- 7. Create team members RLS policies
DROP POLICY IF EXISTS "team_members_select" ON public.team_members;
DROP POLICY IF EXISTS "team_members_insert" ON public.team_members;
DROP POLICY IF EXISTS "team_members_update" ON public.team_members;
DROP POLICY IF EXISTS "team_members_delete" ON public.team_members;

CREATE POLICY "team_members_select" ON public.team_members
  FOR SELECT USING (auth.uid() = owner_id OR auth.uid() = member_id);

CREATE POLICY "team_members_insert" ON public.team_members
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "team_members_update" ON public.team_members
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "team_members_delete" ON public.team_members
  FOR DELETE USING (auth.uid() = owner_id);

-- 8. Create recurring_templates table
CREATE TABLE IF NOT EXISTS public.recurring_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.users_clients(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  due_day INTEGER NOT NULL CHECK (due_day >= 1 AND due_day <= 31),
  last_generated_month TEXT, -- e.g. '2026-06'
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.recurring_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recurring_templates_owner" ON public.recurring_templates
  FOR ALL USING (auth.uid() = user_id OR public.is_team_member(user_id, auth.uid()));

-- 9. Create charge_reminder_logs table
CREATE TABLE IF NOT EXISTS public.charge_reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  charge_id UUID NOT NULL REFERENCES public.charges(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL, -- '7d_before' | '1d_before' | 'due_date' | '3d_overdue'
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(charge_id, reminder_type)
);
ALTER TABLE public.charge_reminder_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "charge_reminder_logs_owner" ON public.charge_reminder_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.charges c
      WHERE c.id = charge_id
      AND (c.user_id = auth.uid() OR public.is_team_member(c.user_id, auth.uid()))
    )
  );

-- 10. Create tags and client_tags tables
CREATE TABLE IF NOT EXISTS public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, name)
);
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tags_owner" ON public.tags
  FOR ALL USING (auth.uid() = user_id OR public.is_team_member(user_id, auth.uid()));

CREATE TABLE IF NOT EXISTS public.client_tags (
  client_id UUID NOT NULL REFERENCES public.users_clients(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (client_id, tag_id)
);
ALTER TABLE public.client_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "client_tags_owner" ON public.client_tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users_clients c
      WHERE c.id = client_id
      AND (c.user_id = auth.uid() OR public.is_team_member(c.user_id, auth.uid()))
    )
  );

-- 11. Create custom_payment_pages table
CREATE TABLE IF NOT EXISTS public.custom_payment_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  logo_url TEXT,
  theme_color TEXT NOT NULL DEFAULT '#000000',
  layout TEXT NOT NULL DEFAULT 'classic',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.custom_payment_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "custom_payment_pages_select" ON public.custom_payment_pages
  FOR SELECT USING (true); -- Publicly viewable for payments

CREATE POLICY "custom_payment_pages_owner" ON public.custom_payment_pages
  FOR ALL USING (
    auth.uid() = user_id 
    OR (public.is_team_member(user_id, auth.uid()) AND public.get_member_role(user_id, auth.uid()) = 'admin')
  );

-- 12. Create Team Policies for pre-existing tables to allow members access
-- For users_clients
DROP POLICY IF EXISTS "users_clients_team" ON public.users_clients;
CREATE POLICY "users_clients_team" ON public.users_clients
  FOR ALL USING (public.is_team_member(user_id, auth.uid()));

-- For charges
DROP POLICY IF EXISTS "charges_team" ON public.charges;
CREATE POLICY "charges_team" ON public.charges
  FOR ALL USING (public.is_team_member(user_id, auth.uid()));

-- For company_settings
DROP POLICY IF EXISTS "company_settings_team" ON public.company_settings;
CREATE POLICY "company_settings_team" ON public.company_settings
  FOR ALL USING (public.is_team_member(user_id, auth.uid()));

-- For whatsapp_connections
DROP POLICY IF EXISTS "whatsapp_connections_team" ON public.whatsapp_connections;
CREATE POLICY "whatsapp_connections_team" ON public.whatsapp_connections
  FOR ALL USING (public.is_team_member(user_id, auth.uid()));

-- For whatsapp_message_logs
DROP POLICY IF EXISTS "whatsapp_message_logs_team" ON public.whatsapp_message_logs;
CREATE POLICY "whatsapp_message_logs_team" ON public.whatsapp_message_logs
  FOR ALL USING (public.is_team_member(user_id, auth.uid()));
