-- Execute uma vez no SQL Editor do Supabase P6.
create table if not exists public.uti_historico (
 id uuid primary key default gen_random_uuid(),
 numero integer not null check (numero between 1 and 10),
 iniciais text not null default '',
 hospital text not null default '',
 data_plantao text not null default '',
 turno text not null default '',
 dados jsonb not null,
 salvo_em timestamptz not null default now(),
 expira_em timestamptz not null default (now() + interval '60 days')
);
create index if not exists uti_historico_numero_idx on public.uti_historico(numero, expira_em desc);
alter table public.uti_historico enable row level security;
-- A API do P6 acessa a tabela somente com a chave secreta no servidor.
-- Para exclusão automática mesmo sem visitas ao site, agende no Supabase:
-- select cron.schedule('p6-historico-60d', '0 3 * * *', $$delete from public.uti_historico where expira_em <= now()$$);
