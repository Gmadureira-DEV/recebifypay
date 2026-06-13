-- 1. Drop trigger and sync function
DROP TRIGGER IF EXISTS trg_sync_user_client_to_charge ON public.users_clients;
DROP FUNCTION IF EXISTS public.sync_user_client_to_charge();

-- 2. Drop columns from users_clients
ALTER TABLE public.users_clients DROP COLUMN IF EXISTS amount;
ALTER TABLE public.users_clients DROP COLUMN IF EXISTS status;
ALTER TABLE public.users_clients DROP COLUMN IF EXISTS due_date;

-- 3. Modify charges table
ALTER TABLE public.charges ADD COLUMN IF NOT EXISTS mercadopago_payment_id text;
ALTER TABLE public.charges ADD COLUMN IF NOT EXISTS pix_copy_paste text;
ALTER TABLE public.charges ADD COLUMN IF NOT EXISTS pix_qr_code text;
ALTER TABLE public.charges ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Migrate data from old columns if they exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'charges' AND column_name = 'mp_payment_id') THEN
    UPDATE public.charges SET mercadopago_payment_id = mp_payment_id WHERE mp_payment_id IS NOT NULL;
    ALTER TABLE public.charges DROP COLUMN IF EXISTS mp_payment_id;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'charges' AND column_name = 'pix_code') THEN
    UPDATE public.charges SET pix_copy_paste = pix_code WHERE pix_code IS NOT NULL;
    ALTER TABLE public.charges DROP COLUMN IF EXISTS pix_code;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'charges' AND column_name = 'pix_qr_base64') THEN
    UPDATE public.charges SET pix_qr_code = pix_qr_base64 WHERE pix_qr_base64 IS NOT NULL;
    ALTER TABLE public.charges DROP COLUMN IF EXISTS pix_qr_base64;
  END IF;
  
  ALTER TABLE public.charges DROP COLUMN IF EXISTS whatsapp_sent;
  ALTER TABLE public.charges DROP COLUMN IF EXISTS description;
END $$;

-- 4. Extend profiles table with company information
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pix_key text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_instance_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS default_message_template text;
