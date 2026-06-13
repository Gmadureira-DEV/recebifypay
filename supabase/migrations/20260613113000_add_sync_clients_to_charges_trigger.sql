-- Create sync trigger function
CREATE OR REPLACE FUNCTION public.sync_user_client_to_charge()
RETURNS TRIGGER AS $$
BEGIN
  -- If inserting a new client, insert a matching charge
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.charges (user_id, client_id, description, amount, due_date, status)
    VALUES (NEW.user_id, NEW.id, 'Mensalidade de ' || NEW.name, NEW.amount, NEW.due_date, NEW.status);
  
  -- If updating an existing client, sync the charge info
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Check if a charge exists for this client
    IF EXISTS (SELECT 1 FROM public.charges WHERE client_id = NEW.id) THEN
      UPDATE public.charges
      SET 
        amount = NEW.amount,
        due_date = NEW.due_date,
        status = NEW.status
      WHERE client_id = NEW.id;
    ELSE
      -- Create a new charge if somehow missing
      INSERT INTO public.charges (user_id, client_id, description, amount, due_date, status)
      VALUES (NEW.user_id, NEW.id, 'Mensalidade de ' || NEW.name, NEW.amount, NEW.due_date, NEW.status);
    END IF;
  
  -- If deleting a client, delete matching charges
  ELSIF (TG_OP = 'DELETE') THEN
    DELETE FROM public.charges WHERE client_id = OLD.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger definition
DROP TRIGGER IF EXISTS trg_sync_user_client_to_charge ON public.users_clients;
CREATE TRIGGER trg_sync_user_client_to_charge
  AFTER INSERT OR UPDATE OR DELETE ON public.users_clients
  FOR EACH ROW EXECUTE FUNCTION public.sync_user_client_to_charge();
