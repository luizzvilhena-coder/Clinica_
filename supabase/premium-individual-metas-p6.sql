
alter table public.clinica_profissionais add column if not exists premium_automatico boolean not null default false;
do $$
begin
 if (select count(*) from public.clinica_profissionais where administrador and ativo and lower(nome_completo) like '%luiz%vilhena%') <> 1 then
  raise exception 'Conta proprietária não identificada unicamente';
 end if;
 update public.clinica_profissionais set premium_automatico=true where administrador and ativo and lower(nome_completo) like '%luiz%vilhena%';
end $$;
create table if not exists public.clinica_metas_modelos_p6 (
 profissional_id uuid not null,
 contexto text not null check(length(contexto) between 1 and 250),
 modelos text[] not null check(cardinality(modelos) between 1 and 12),
 atualizado_em timestamptz not null default now(),
 primary key(profissional_id,contexto)
);
alter table public.clinica_metas_modelos_p6 enable row level security;
revoke all on public.clinica_metas_modelos_p6 from public,anon,authenticated;
grant select,insert,update,delete on public.clinica_metas_modelos_p6 to service_role;
