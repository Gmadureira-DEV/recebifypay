-- Create sequence for receipt numbers
CREATE SEQUENCE IF NOT EXISTS public.receipt_number_seq START 1;

-- Create function to generate formatted receipt numbers
CREATE OR REPLACE FUNCTION public.next_receipt_number()
RETURNS TEXT AS $$
DECLARE
  next_val BIGINT;
  current_year INT;
BEGIN
  SELECT nextval('public.receipt_number_seq') INTO next_val;
  SELECT EXTRACT(YEAR FROM CURRENT_DATE)::INT INTO current_year;
  RETURN 'REC-' || current_year || '-' || lpad(next_val::text, 6, '0');
END;
$$ LANGUAGE plpgsql;

-- Create receipts table
CREATE TABLE IF NOT EXISTS public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.charges(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.users_clients(id) ON DELETE SET NULL,
  amount NUMERIC NOT NULL,
  description TEXT,
  receipt_number TEXT NOT NULL UNIQUE DEFAULT public.next_receipt_number(),
  issued_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sent_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft', 'sent', 'failed'
  pdf_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies
CREATE POLICY "receipts_select_own" ON public.receipts
  FOR SELECT USING (auth.uid() = user_id OR public.is_team_member(user_id, auth.uid()));

CREATE POLICY "receipts_insert_own" ON public.receipts
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_team_member(user_id, auth.uid()));

CREATE POLICY "receipts_update_own" ON public.receipts
  FOR UPDATE USING (auth.uid() = user_id OR (public.is_team_member(user_id, auth.uid()) AND public.get_member_role(user_id, auth.uid()) = 'admin'));

CREATE POLICY "receipts_delete_own" ON public.receipts
  FOR DELETE USING (auth.uid() = user_id OR (public.is_team_member(user_id, auth.uid()) AND public.get_member_role(user_id, auth.uid()) = 'admin'));

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_receipts_user ON public.receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_receipts_payment ON public.receipts(payment_id);
CREATE INDEX IF NOT EXISTS idx_receipts_client ON public.receipts(client_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_receipts_number ON public.receipts(receipt_number);
