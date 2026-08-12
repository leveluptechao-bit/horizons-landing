# Horizons — Landing Page

Landing page + backend funcional para a **Horizons**, plataforma que conecta marcas a nano influencers em Angola.
Produto **Vexa Tech Studios**.

## Stack

- Frontend: HTML/CSS/JS puro (sem build step), deploy no Vercel
- Backend: Supabase (Postgres + Edge Functions)
- Email: Resend, disparado via Postgres trigger (`pg_net`) em cada inscrição na waitlist

## Estrutura

```
index.html                                 -> landing page (deploy direto no Vercel)
supabase/migrations/                        -> schema da tabela horizons_waitlist + trigger
supabase/functions/waitlist-notify/         -> edge function que envia os emails via Resend
```

## Setup

1. Cria um projeto Supabase e corre as migrations em `supabase/migrations/` (por ordem).
2. Na migration do trigger, substitui `<SUPABASE_PROJECT_URL>` e `<WEBHOOK_SECRET>` pelos valores reais.
3. Deploy da edge function (`supabase functions deploy waitlist-notify`) com as env vars:
   - `RESEND_API_KEY`
   - `NOTIFY_TO`
   - `FROM_ADDRESS`
   - `WEBHOOK_SECRET` (tem de bater com o usado na migration do trigger)
4. No `index.html`, atualiza `SUPABASE_URL` e `SUPABASE_KEY` (publishable key — segura para expor no client).
5. Deploy do `index.html` no Vercel (ou qualquer static host).

## Waitlist

Cada inscrição (marca ou criador) guarda: nome, email, telefone (opcional), província, nicho, mensagem.
Dispara automaticamente:
- Notificação para o dono do produto
- Email de confirmação para quem se inscreveu
