create table if not exists public.uti_painel_metadados (id integer primary key check (id=1), dados jsonb not null default '{}'::jsonb, atualizado_em timestamptz not null default now());
alter table public.uti_painel_metadados enable row level security;
