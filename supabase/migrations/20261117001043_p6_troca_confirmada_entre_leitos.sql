create or replace function public.p6_transferir_ou_trocar_leitos(
  p_setor_origem text, p_numero_origem integer,
  p_setor_destino text, p_numero_destino integer,
  p_versao_origem bigint, p_versao_destino bigint,
  p_geracao bigint, p_confirmar_troca boolean
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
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
  if p_setor_origem is null or not (p_setor_origem = any(setores))
    or p_setor_destino is null or not (p_setor_destino = any(setores))
    or p_numero_origem is null or p_numero_origem not between 1 and 10
    or p_numero_destino is null or p_numero_destino not between 1 and 10
    or (p_setor_origem = p_setor_destino and p_numero_origem = p_numero_destino)
    or p_confirmar_troca is null then
    return jsonb_build_object('error','setor_ou_leito_invalido');
  end if;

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
$$;

revoke execute on function public.p6_transferir_ou_trocar_leitos(text,integer,text,integer,bigint,bigint,bigint,boolean)
  from public, anon, authenticated;
grant execute on function public.p6_transferir_ou_trocar_leitos(text,integer,text,integer,bigint,bigint,bigint,boolean)
  to service_role;
