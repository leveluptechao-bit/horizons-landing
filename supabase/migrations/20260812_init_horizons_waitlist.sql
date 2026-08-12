-- Horizons: tabela de waitlist (marcas e influencers)

create table public.horizons_waitlist (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tipo text not null check (tipo in ('marca', 'influencer')),
  nome text not null,
  telefone text,
  provincia text,
  nicho text,
  mensagem text
);

alter table public.horizons_waitlist enable row level security;

create policy "Permitir inscricao publica"
  on public.horizons_waitlist
  for insert
  to anon
  with check (true);

create index horizons_waitlist_tipo_idx on public.horizons_waitlist (tipo);
create index horizons_waitlist_created_at_idx on public.horizons_waitlist (created_at desc);

-- Email passa a ser campo obrigatorio, telefone fica opcional
alter table public.horizons_waitlist rename column contacto to telefone;
alter table public.horizons_waitlist alter column telefone drop not null;
alter table public.horizons_waitlist add column email text not null default '';
alter table public.horizons_waitlist alter column email drop default;
