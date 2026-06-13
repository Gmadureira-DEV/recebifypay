-- Create company_settings table
CREATE TABLE IF NOT EXISTS public.company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  pix_key_type text NOT NULL,
  pix_key text NOT NULL,
  pix_receiver_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "company_settings_select_own" ON public.company_settings;
DROP POLICY IF EXISTS "company_settings_insert_own" ON public.company_settings;
DROP POLICY IF EXISTS "company_settings_update_own" ON public.company_settings;

-- Create policies for owner access
CREATE POLICY "company_settings_select_own" ON public.company_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "company_settings_insert_own" ON public.company_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "company_settings_update_own" ON public.company_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Create update trigger for updated_at
DROP TRIGGER IF EXISTS update_company_settings_updated_at ON public.company_settings;
CREATE TRIGGER update_company_settings_updated_at
  BEFORE UPDATE ON public.company_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
