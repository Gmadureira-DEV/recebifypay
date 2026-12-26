# Como ligar o piloto

1. Faça backup do banco no Supabase antes de tudo.
2. Na Vercel, crie `CRON_SECRET` (longo e aleatório) e `PUBLIC_APP_URL`.
3. Aplique a migração nova: `npm run db:push`.
4. Publique o código e rode `npm run build` para conferir.
5. Em Configurações → Chave Pix, cole o Access Token do Mercado Pago da empresa (a conta precisa ter uma chave Pix cadastrada).
6. Faça um teste real com valor baixo: crie a cobrança, pague e confira se ela vira "paga".

Observações
- Os lembretes rodam uma vez por dia, por volta das 9h (horário de Brasília).
- O token fica em uma tabela que só o servidor acessa. Não há criptografia própria do app.
- Clientes sem e-mail recebem um endereço técnico no Mercado Pago.
- Voltar atrás: use o zip de backup ou o commit anterior (`2cf1a33`).
