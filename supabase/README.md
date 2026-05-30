# Supabase — schema e deploy

O app espera as tabelas em `supabase/migrations/`. Se no painel só existir `secrets`, as migrations **nunca foram aplicadas** no projeto remoto.

## Login após cadastro

Se o login falhar com "credenciais inválidas" logo após criar conta, o e-mail **não foi confirmado**.

- **Produção com confirmação:** o usuário deve clicar no link do e-mail antes de entrar.
- **Login imediato após signup:** em Supabase → Authentication → Providers → Email, desative **Confirm email**.

Usuários já criados sem confirmação: Authentication → Users → confirmar manualmente ou reenviar confirmação.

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

Após criar sua conta, no SQL Editor do Supabase: Faça tal coisa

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
