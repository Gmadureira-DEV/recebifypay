# Supabase — schema e deploy

O app espera as tabelas em `supabase/migrations/`. Se no painel só existir `secrets`, as migrations **nunca foram aplicadas** no projeto remoto.

## 1. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha URL + chaves do projeto Supabase.

No **Vercel**, configure as mesmas variáveis (incluindo `SUPABASE_SERVICE_ROLE_KEY` só no servidor).

## 2. Aplicar migrations

```bash
npx supabase login
npx supabase link --project-ref iahpasztutuhtsdfpknr
npm run db:push
```

## 3. Primeiro administrador

Após criar sua conta, no SQL Editor do Supabase:

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('SEU_USER_UUID', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```

O UUID está em **Authentication → Users**.

## 4. Regenerar types (opcional)

```bash
npm run db:types
```
