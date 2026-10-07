create table if not exists public.uti_leitos (
 numero integer primary key check (numero between 1 and 10),
 dados jsonb not null default '{}'::jsonb,
 saved_at bigint not null,
 versao bigint not null default 1,
 updated_at timestamptz not null default now()
);
create index if not exists uti_leitos_updated_at_idx on public.uti_leitos(updated_at);
