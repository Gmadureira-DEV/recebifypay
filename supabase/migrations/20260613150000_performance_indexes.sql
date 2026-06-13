-- Performance tuning indexes for RecebifyPay under high load (100 users, 1000 clients, 1000 faturas)

-- 1. Index for client-charge relationship (improves dashboard and clients tab joins)
CREATE INDEX IF NOT EXISTS idx_charges_client_id ON public.charges(client_id);

-- 2. Index for team member queries (highly critical for is_team_member RLS functions)
CREATE INDEX IF NOT EXISTS idx_team_members_member_id ON public.team_members(member_id);

-- 3. Indexes for recurring billing templates
CREATE INDEX IF NOT EXISTS idx_recurring_templates_user_id ON public.recurring_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_templates_client_id ON public.recurring_templates(client_id);

-- 4. Index for tags joined query
CREATE INDEX IF NOT EXISTS idx_client_tags_tag_id ON public.client_tags(tag_id);

-- 5. Index for charge reminder logs
CREATE INDEX IF NOT EXISTS idx_charge_reminder_logs_charge_id ON public.charge_reminder_logs(charge_id);
