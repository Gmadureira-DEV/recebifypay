-- 1. Add columns to users_clients as nullable initially
ALTER TABLE public.users_clients ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.users_clients ADD COLUMN IF NOT EXISTS amount numeric;
ALTER TABLE public.users_clients ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.users_clients ADD COLUMN IF NOT EXISTS due_date date;

-- 2. Migrate existing client data from old public.clients table to public.users_clients (if any)
INSERT INTO public.users_clients (id, user_id, name, email, phone, amount, status, due_date, created_at)
SELECT 
  id, 
  user_id, 
  name, 
  coalesce(email, 'no-email@example.com'), 
  coalesce(phone, ''), 
  coalesce(plan_value, 0), 
  coalesce(status, 'pending'), 
  coalesce(make_date(extract(year from now())::int, extract(month from now())::int, coalesce(due_day, 5)), CURRENT_DATE),
  created_at
FROM public.clients
ON CONFLICT (id) DO NOTHING;

-- 3. Enforce NOT NULL constraints on users_clients for new mandatory fields
ALTER TABLE public.users_clients ALTER COLUMN email SET NOT NULL;
ALTER TABLE public.users_clients ALTER COLUMN amount SET NOT NULL;
ALTER TABLE public.users_clients ALTER COLUMN due_date SET NOT NULL;

-- 4. Redirect foreign key constraint in public.charges (charges columns remain intact)
ALTER TABLE public.charges DROP CONSTRAINT IF EXISTS charges_client_id_fkey;
ALTER TABLE public.charges ADD CONSTRAINT charges_client_id_fkey 
  FOREIGN KEY (client_id) REFERENCES public.users_clients(id) ON DELETE SET NULL;
