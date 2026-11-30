
create table if not exists public.clinica_dicionario_p6 (
 profissional_id uuid not null,
 topico text not null check (length(topico) between 1 and 60),
 termo text not null check (termo ~ '^[A-Z]{2,24}$'),
 canonico text check (length(canonico) between 1 and 90),
 status text not null check (status in ('consultando','sugerido','confirmado','bloqueado')),
 atualizado_em timestamptz not null default now(),
 primary key (profissional_id,topico,termo)
);
alter table public.clinica_dicionario_p6 enable row level security;
revoke all on public.clinica_dicionario_p6 from public,anon,authenticated;
grant select,insert,update,delete on public.clinica_dicionario_p6 to service_role;
create table if not exists public.clinica_dicionario_limite_p6 (
 dia date primary key,
 consultas integer not null default 0 check (consultas between 0 and 30)
);
alter table public.clinica_dicionario_limite_p6 enable row level security;
revoke all on public.clinica_dicionario_limite_p6 from public,anon,authenticated;
grant select,insert,update,delete on public.clinica_dicionario_limite_p6 to service_role;
create or replace function public.clinica_reservar_consulta_dicionario_p6()
returns boolean language plpgsql security invoker set search_path = '' as $$
declare reservado integer;
begin
 insert into public.clinica_dicionario_limite_p6 as l(dia,consultas)
 values ((now() at time zone 'America/Belem')::date,1)
 on conflict(dia) do update set consultas=l.consultas+1 where l.consultas<30
 returning consultas into reservado;
 return reservado is not null;
end;
$$;
revoke all on function public.clinica_reservar_consulta_dicionario_p6() from public,anon,authenticated;
grant execute on function public.clinica_reservar_consulta_dicionario_p6() to service_role;
