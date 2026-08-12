-- Trigger: dispara a edge function waitlist-notify em cada INSERT na waitlist
-- Requer a extensao pg_net (create extension if not exists pg_net;)
-- e a env var WAITLIST_WEBHOOK_SECRET a bater com o secret configurado na edge function.

create or replace function public.notify_waitlist_signup()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := '<SUPABASE_PROJECT_URL>/functions/v1/waitlist-notify',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', '<WEBHOOK_SECRET>'
    ),
    body := jsonb_build_object(
      'tipo', new.tipo,
      'nome', new.nome,
      'email', new.email,
      'telefone', new.telefone,
      'provincia', new.provincia,
      'nicho', new.nicho,
      'mensagem', new.mensagem
    )
  );
  return new;
end;
$$;

create trigger trg_notify_waitlist_signup
after insert on public.horizons_waitlist
for each row
execute function public.notify_waitlist_signup();
