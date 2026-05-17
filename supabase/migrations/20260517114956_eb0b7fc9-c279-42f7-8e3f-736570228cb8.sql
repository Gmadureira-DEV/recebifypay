
-- Add client_count column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS client_count text;

-- CLIENTS
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  phone text,
  email text,
  plan_name text,
  plan_value numeric,
  due_day integer,
  status text NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "clients_select_own" ON public.clients FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "clients_insert_own" ON public.clients FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "clients_update_own" ON public.clients FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "clients_delete_own" ON public.clients FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_clients_user ON public.clients(user_id);

-- CHARGES
CREATE TABLE public.charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  description text,
  amount numeric NOT NULL DEFAULT 0,
  due_date date,
  status text NOT NULL DEFAULT 'pending',
  pix_code text,
  pix_qr_base64 text,
  mp_payment_id text,
  whatsapp_sent boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.charges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "charges_select_own" ON public.charges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "charges_insert_own" ON public.charges FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "charges_update_own" ON public.charges FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "charges_delete_own" ON public.charges FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_charges_user ON public.charges(user_id);
CREATE INDEX idx_charges_status ON public.charges(status);

-- WHATSAPP CONNECTIONS
CREATE TABLE public.whatsapp_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  instance_id text,
  token text,
  phone_number text,
  status text NOT NULL DEFAULT 'disconnected',
  connected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wac_select_own" ON public.whatsapp_connections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "wac_insert_own" ON public.whatsapp_connections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "wac_update_own" ON public.whatsapp_connections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "wac_delete_own" ON public.whatsapp_connections FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_wac_user ON public.whatsapp_connections(user_id);
