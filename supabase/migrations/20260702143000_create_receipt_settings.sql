-- Create receipt_settings table
CREATE TABLE IF NOT EXISTS public.receipt_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT,
  trade_name TEXT,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#10b981',
  title_color TEXT DEFAULT '#111827',
  accent_color TEXT DEFAULT '#3b82f6',
  footer_message TEXT,
  custom_message TEXT,
  cnpj TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.receipt_settings ENABLE ROW LEVEL SECURITY;

-- Select policies: Owner and team members can view
CREATE POLICY "receipt_settings_select" ON public.receipt_settings
  FOR SELECT USING (auth.uid() = user_id OR public.is_team_member(user_id, auth.uid()));

-- Insert policies: Owner can insert
CREATE POLICY "receipt_settings_insert" ON public.receipt_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Update policies: Owner can update
CREATE POLICY "receipt_settings_update" ON public.receipt_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Delete policies: Owner can delete
CREATE POLICY "receipt_settings_delete" ON public.receipt_settings
  FOR DELETE USING (auth.uid() = user_id);

-- Setup Storage Bucket for receipt logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipt-logos',
  'receipt-logos',
  true,
  2097152, -- 2MB max size
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage object policies for receipt-logos bucket
CREATE POLICY "Allow public read on receipt-logos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'receipt-logos');

CREATE POLICY "Allow authenticated insert on receipt-logos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipt-logos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Allow authenticated update on receipt-logos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'receipt-logos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Allow authenticated delete on receipt-logos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipt-logos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
