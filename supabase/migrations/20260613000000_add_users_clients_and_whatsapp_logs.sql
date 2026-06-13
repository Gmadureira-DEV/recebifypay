-- Create users_clients table
CREATE TABLE public.users_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.users_clients ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation Policies for users_clients
CREATE POLICY "users_clients_select_own" ON public.users_clients
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "users_clients_insert_own" ON public.users_clients
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users_clients_update_own" ON public.users_clients
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "users_clients_delete_own" ON public.users_clients
  FOR DELETE USING (auth.uid() = user_id);

-- Create users_clients Index
CREATE INDEX idx_users_clients_user ON public.users_clients(user_id);

-- Create whatsapp_message_logs table
CREATE TABLE public.whatsapp_message_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.users_clients(id) ON DELETE SET NULL,
  phone text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'rate_limited'
  error_message text,
  message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

-- Enable RLS
ALTER TABLE public.whatsapp_message_logs ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation Policies for whatsapp_message_logs
CREATE POLICY "wml_select_own" ON public.whatsapp_message_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "wml_insert_own" ON public.whatsapp_message_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance and rate checking
CREATE INDEX idx_wml_user ON public.whatsapp_message_logs(user_id);
CREATE INDEX idx_wml_phone_created ON public.whatsapp_message_logs(phone, created_at);
