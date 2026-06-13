-- Remover restrição NOT NULL da coluna email na tabela users_clients
ALTER TABLE public.users_clients ALTER COLUMN email DROP NOT NULL;
