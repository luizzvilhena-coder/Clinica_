-- Configuração compartilhada e sessões cifradas dos portais hospitalares.
-- Não altera tabelas nem registros de pacientes.
begin;

create table if not exists public.uti_painel_metadados (
 id integer primary key default 1 check (id = 1),
 dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object'),
 updated_at timestamptz not null default now()
);

alter table public.uti_painel_metadados enable row level security;
revoke all on table public.uti_painel_metadados from public, anon, authenticated;
grant select, insert, update on table public.uti_painel_metadados to service_role;

insert into public.uti_painel_metadados (id, dados)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
commit;
