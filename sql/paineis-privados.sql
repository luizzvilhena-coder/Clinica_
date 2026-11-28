create table public.p6_paineis_privados (
 setor text primary key,
 dono_id uuid not null references auth.users(id),
 nome text not null check (length(trim(nome)) between 1 and 80),
 crm_numero text not null,
 crm_uf text not null,
 criado_em timestamptz not null default now(),
 check (split_part(setor,':',2)=dono_id::text and setor like 'UTI privada:%')
);
create index p6_paineis_privados_dono on public.p6_paineis_privados(dono_id);
alter table public.p6_paineis_privados enable row level security;
revoke all on public.p6_paineis_privados from anon,authenticated;
grant all on public.p6_paineis_privados to service_role;
grant select on public.p6_paineis_privados to authenticated;
create policy paineis_do_proprio_usuario on public.p6_paineis_privados for select to authenticated using ((select auth.uid())=dono_id);
alter table public.p6_setor_leitos drop constraint p6_setor_leitos_setor_check;
alter table public.p6_setor_leitos add constraint p6_setor_leitos_setor_check check (setor in ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria') or (length(setor)<=810 and setor ~ '^UTI privada:[0-9a-f-]{36}:[0-9a-f-]{36}:[^:]+$'));
alter table public.p6_setor_historico drop constraint p6_setor_historico_setor_check;
alter table public.p6_setor_historico add constraint p6_setor_historico_setor_check check (setor in ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria') or (length(setor)<=810 and setor ~ '^UTI privada:[0-9a-f-]{36}:[0-9a-f-]{36}:[^:]+$'));
CREATE OR REPLACE FUNCTION public.p6_limpar_leito_setor(p_setor text, p_numero integer, p_versao bigint, p_geracao bigint, p_paciente_chave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_geracao bigint;
  v_dados jsonb;
  v_versao bigint;
begin
  if (p_setor not in ('UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria') and not exists(select 1 from public.p6_paineis_privados p where p.setor=p_setor))
     or p_numero not between 1 and 10 or p_versao < 1 then
    return jsonb_build_object('error','setor_ou_leito_invalido');
  end if;

  select geracao into v_geracao from public.uti_painel_estado where id=1 for share;
  if v_geracao is distinct from p_geracao then
    return jsonb_build_object('error','painel_atualizado');
  end if;

  select dados,versao into v_dados,v_versao
  from public.p6_setor_leitos where setor=p_setor and numero=p_numero for update;
  if v_dados is null or v_dados='{}'::jsonb or v_versao is distinct from p_versao then
    return jsonb_build_object('error','conflito');
  end if;

  if coalesce(p_paciente_chave,'')<>'' then
    insert into public.p6_setor_historico (setor,numero,paciente_chave,dados,salvo_em)
    values (p_setor,p_numero,p_paciente_chave,v_dados,now())
    on conflict (setor,paciente_chave) do update
    set numero=excluded.numero,dados=excluded.dados,salvo_em=excluded.salvo_em;
  end if;

  update public.p6_setor_leitos set dados='{}'::jsonb, versao=v_versao+1, updated_at=now()
  where setor=p_setor and numero=p_numero;

  return jsonb_build_object('ok',true,'versao',v_versao+1);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.p6_transferir_ou_trocar_leitos(p_setor_origem text, p_numero_origem integer, p_setor_destino text, p_numero_destino integer, p_versao_origem bigint, p_versao_destino bigint, p_geracao bigint, p_confirmar_troca boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  geracao_atual bigint;
  leito record;
  leitura record;
  origem record;
  destino record;
  destino_ocupado boolean;
  setores constant text[] := array[
    'UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322',
    'Sala Vermelha','Sala Amarela','Enfermaria','Pediatria'
  ];
begin
  if p_setor_origem is null or (not (p_setor_origem = any(setores)) and not exists(select 1 from public.p6_paineis_privados p where p.setor=p_setor_origem))
    or p_setor_destino is null or (not (p_setor_destino = any(setores)) and not exists(select 1 from public.p6_paineis_privados p where p.setor=p_setor_destino))
    or p_numero_origem is null or p_numero_origem not between 1 and 10
    or p_numero_destino is null or p_numero_destino not between 1 and 10
    or (p_setor_origem = p_setor_destino and p_numero_origem = p_numero_destino)
    or p_confirmar_troca is null then
    return jsonb_build_object('error','setor_ou_leito_invalido');
  end if;

  if (p_setor_origem like 'UTI privada:%' or p_setor_destino like 'UTI privada:%') and p_setor_origem<>p_setor_destino then return jsonb_build_object('error','painel_privado'); end if;
  select geracao into geracao_atual from public.uti_painel_estado where id = 1 for share;
  if geracao_atual is null or geracao_atual is distinct from p_geracao then
    return jsonb_build_object('error','painel_atualizado');
  end if;
  perform pg_advisory_xact_lock(hashtext('p6_setor_transferir'));

  for leito in
    select * from (values
      (true, p_setor_origem, p_numero_origem),
      (false, p_setor_destino, p_numero_destino)
    ) as selecionados(eh_origem, setor, numero)
    order by setor, numero
  loop
    if leito.setor = 'UTI' then
      select dados, saved_at, versao into leitura
      from public.uti_leitos where numero = leito.numero for update;
    else
      select dados, saved_at, versao into leitura
      from public.p6_setor_leitos where setor = leito.setor and numero = leito.numero for update;
    end if;

    if leito.eh_origem then origem := leitura;
    else destino := leitura;
    end if;
  end loop;

  if coalesce(origem.versao,0) is distinct from p_versao_origem
    or coalesce(destino.versao,0) is distinct from p_versao_destino then
    return jsonb_build_object('error','conflito_de_versao');
  end if;
  if coalesce(origem.dados,'{}'::jsonb) = '{}'::jsonb then
    return jsonb_build_object('error','origem_vazia');
  end if;

  destino_ocupado := coalesce(destino.dados,'{}'::jsonb) <> '{}'::jsonb;
  if destino_ocupado is distinct from p_confirmar_troca then
    return jsonb_build_object('error','destino_alterado');
  end if;

  if p_setor_destino = 'UTI' then
    insert into public.uti_leitos as atual (numero,dados,saved_at,versao,updated_at)
    values (p_numero_destino,origem.dados,origem.saved_at,p_versao_destino+1,now())
    on conflict (numero) do update set
      dados=excluded.dados, saved_at=excluded.saved_at, versao=excluded.versao, updated_at=excluded.updated_at
    where atual.versao=p_versao_destino;
  else
    insert into public.p6_setor_leitos as atual (setor,numero,dados,saved_at,versao,updated_at)
    values (p_setor_destino,p_numero_destino,origem.dados,origem.saved_at,p_versao_destino+1,now())
    on conflict (setor,numero) do update set
      dados=excluded.dados, saved_at=excluded.saved_at, versao=excluded.versao, updated_at=excluded.updated_at
    where atual.versao=p_versao_destino;
  end if;
  if not found then return jsonb_build_object('error','conflito_de_versao'); end if;

  if p_setor_origem = 'UTI' then
    update public.uti_leitos set
      dados=coalesce(destino.dados,'{}'::jsonb),
      saved_at=case when destino_ocupado then destino.saved_at else origem.saved_at end,
      versao=p_versao_origem+1, updated_at=now()
    where numero=p_numero_origem;
  else
    update public.p6_setor_leitos set
      dados=coalesce(destino.dados,'{}'::jsonb),
      saved_at=case when destino_ocupado then destino.saved_at else origem.saved_at end,
      versao=p_versao_origem+1, updated_at=now()
    where setor=p_setor_origem and numero=p_numero_origem;
  end if;

  return jsonb_build_object('ok',true,'operacao',case when destino_ocupado then 'troca' else 'transferencia' end);
end
$function$
;
revoke all on function public.p6_limpar_leito_setor(text,integer,bigint,bigint,text) from public,anon,authenticated;
revoke all on function public.p6_transferir_ou_trocar_leitos(text,integer,text,integer,bigint,bigint,bigint,boolean) from public,anon,authenticated;
grant execute on function public.p6_limpar_leito_setor(text,integer,bigint,bigint,text) to service_role;
grant execute on function public.p6_transferir_ou_trocar_leitos(text,integer,text,integer,bigint,bigint,bigint,boolean) to service_role;
