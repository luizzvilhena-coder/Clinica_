-- Executado como migration remota pelo conector Supabase; não altera registros clínicos existentes.
create table if not exists public.clinica_profissionais (
 id uuid primary key references auth.users(id) on delete cascade,
 nome_completo text not null check(length(nome_completo) between 5 and 160),
 nome_profissional text not null check(length(nome_profissional) between 3 and 100),
 crm_numero text not null check(crm_numero ~ '^[0-9]{1,12}$'),
 crm_uf text not null check(crm_uf in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
 data_nascimento date not null,cpf text check(cpf is null or cpf ~ '^[0-9]{11}$'),cns text check(cns is null or cns ~ '^[0-9]{15}$'),
 ativo boolean not null default false,criado_em timestamptz not null default now()
);
alter table public.clinica_profissionais enable row level security;
revoke all on public.clinica_profissionais from anon,authenticated;
grant select on public.clinica_profissionais to authenticated;
grant all on public.clinica_profissionais to service_role;
drop policy if exists clinica_perfil_proprio on public.clinica_profissionais;
create policy clinica_perfil_proprio on public.clinica_profissionais for select to authenticated using ((select auth.uid())=id);
create table if not exists public.clinica_auditoria (
 id bigint generated always as identity primary key,registrado_em timestamptz not null default clock_timestamp(),
 autor_id uuid,autor jsonb not null,operacao text not null,tabela text not null,chave jsonb not null default '{}'::jsonb,campos text[] not null default '{}'
);
alter table public.clinica_auditoria enable row level security;
revoke all on public.clinica_auditoria from anon,authenticated;
grant select,insert on public.clinica_auditoria to service_role;
grant usage,select on sequence public.clinica_auditoria_id_seq to service_role;
create index if not exists clinica_auditoria_data_idx on public.clinica_auditoria(registrado_em desc);
create index if not exists clinica_auditoria_autor_idx on public.clinica_auditoria(autor_id,registrado_em desc);
create table if not exists public.clinica_receituarios (
 id uuid primary key default gen_random_uuid(),aplicativo text not null check(aplicativo in ('p6','psm')),
 paciente_chave text not null check(paciente_chave ~ '^[a-f0-9]{64}$'),paciente text not null,prontuario text,
 data date not null,hospital_cnes text not null check(hospital_cnes in ('2337339','2694778')),texto text not null check(length(texto) between 1 and 20000),
 autor_id uuid references public.clinica_profissionais(id) on delete set null,autor jsonb not null,criado_em timestamptz not null default now()
);
alter table public.clinica_receituarios enable row level security;
revoke all on public.clinica_receituarios from anon,authenticated;
grant select,insert on public.clinica_receituarios to service_role;
create index if not exists clinica_receituarios_paciente_idx on public.clinica_receituarios(aplicativo,paciente_chave,criado_em desc);
create or replace function public.clinica_registrar_autor() returns trigger language plpgsql security invoker set search_path='' as $$
declare
 h jsonb:=coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb;
 autor jsonb;antes jsonb;depois jsonb;velho jsonb;novo jsonb;campos text[];identificador jsonb;uid uuid;
begin
 begin autor:=coalesce(nullif(h->>'x-clinica-autor',''),'{}')::jsonb;exception when others then autor:='{}'::jsonb;end;
 if coalesce(autor->>'id','')<>'' then
  uid:=(autor->>'id')::uuid;
  select jsonb_build_object('id',p.id,'nome',p.nome_completo,'nomeProfissional',p.nome_profissional,'crmNumero',p.crm_numero,'crmUf',p.crm_uf,'modo','profissional') into autor from public.clinica_profissionais p where p.id=uid and p.ativo;
  if autor is null then raise exception 'Cadastro profissional inativo.';end if;
 elsif autor='{}'::jsonb then autor:=jsonb_build_object('id',null,'nome','Sistema / sessão anterior','modo','sistema');
 end if;
 antes:=case when TG_OP='INSERT' then '{}'::jsonb else to_jsonb(OLD) end;
 depois:=case when TG_OP='DELETE' then '{}'::jsonb else to_jsonb(NEW) end;
 if TG_OP='UPDATE' and antes=depois then return NEW;end if;
 velho:=case when jsonb_typeof(antes->'dados')='object' then antes->'dados' else antes end;
 novo:=case when jsonb_typeof(depois->'dados')='object' then depois->'dados' else depois end;
 select coalesce(array_agg(k order by k),'{}') into campos from (select jsonb_object_keys(velho||novo) as k) q where velho->k is distinct from novo->k;
 identificador:=jsonb_strip_nulls(jsonb_build_object('id',coalesce(depois->'id',antes->'id'),'numero',coalesce(depois->'numero',antes->'numero'),'setor',coalesce(depois->'setor',antes->'setor')));
 insert into public.clinica_auditoria(autor_id,autor,operacao,tabela,chave,campos) values(uid,autor,TG_OP,TG_TABLE_NAME,identificador,campos);
 if TG_OP='DELETE' then return OLD;end if;return NEW;
end $$;
revoke all on function public.clinica_registrar_autor() from public,anon,authenticated;
grant execute on function public.clinica_registrar_autor() to service_role;
-- Triggers use only named tables from this application, never other NextPEP/enfermaria products.
do $$ declare nome text;begin
 foreach nome in array array['uti_leitos','uti_historico','uti_painel_estado','p6_setor_leitos','p6_setor_historico','p6_enfermaria_leitos','p6_enfermaria_historico','passagem_editavel_atual','passagem_editavel_versoes','discussoes_clinicas_ia','clinica_receituarios'] loop
  if to_regclass('public.'||nome) is not null then
   execute format('drop trigger if exists clinica_autoria on public.%I',nome);
   execute format('create trigger clinica_autoria after insert or update or delete on public.%I for each row execute function public.clinica_registrar_autor()',nome);
  end if;
 end loop;
end $$;
-- Server-side RPCs stay available to service_role and cannot bypass the login through the public API.
do $$ declare r record;begin
 for r in select p.oid::regprocedure as assinatura from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'p6_%' or p.proname like 'uti_%' or p.proname like 'rm_%') loop
  execute format('revoke execute on function %s from public,anon,authenticated',r.assinatura);
  execute format('grant execute on function %s to service_role',r.assinatura);
 end loop;
end $$;
