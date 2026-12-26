-- Token do Mercado Pago de cada empresa. Sem políticas: só o servidor (service role) acessa.
CREATE TABLE public.mercadopago_accounts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  webhook_key uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mercadopago_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mercadopago_accounts FROM anon, authenticated;

-- Se o valor mudar, o Pix antigo deixa de valer.
CREATE OR REPLACE FUNCTION public.clear_pix_on_amount_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.amount IS DISTINCT FROM OLD.amount THEN
    NEW.pix_copy_paste := NULL;
    NEW.pix_qr_code := NULL;
    NEW.mercadopago_payment_id := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER charges_clear_pix BEFORE UPDATE ON public.charges
  FOR EACH ROW EXECUTE FUNCTION public.clear_pix_on_amount_change();
