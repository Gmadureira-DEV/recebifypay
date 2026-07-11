-- Habilita a publicação supabase_realtime para a tabela public.profiles
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

-- Tenta adicionar a tabela profiles à publicação
-- Se já estiver adicionada, ignora silenciosamente para evitar erros
do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception
  when duplicate_object then
    null;
  when others then
    -- Se por acaso a tabela não puder ser adicionada (ex: publicação não permite ou já existe), ignora
    null;
end $$;
