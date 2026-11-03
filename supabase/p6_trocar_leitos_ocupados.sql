-- Executar no projeto Supabase do P6 antes de publicar a interface.
-- Uma chamada RPC executa a troca inteira na mesma transação.
create or replace function public.p6_transferir_leito(
  p_origem integer,
  p_destino integer,
  p_geracao bigint,
  p_versao_origem bigint,
  p_versao_destino bigint
) returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  g bigint;
  a record;
  b record;
  afetados integer;
begin
  if p_origem not between 1 and 10 or p_destino not between 1 and 10 or p_origem = p_destino then
    return jsonb_build_object('error', 'leitos_invalidos');
  end if;
  select geracao into g from public.uti_painel_estado where id = 1 for share;
  if g is distinct from p_geracao then
    return jsonb_build_object('error', 'painel_atualizado');
  end if;

  perform numero from public.uti_leitos
    where numero in (p_origem, p_destino) order by numero for update;
  select * into a from public.uti_leitos where numero = p_origem;
  select * into b from public.uti_leitos where numero = p_destino;
  if a.numero is null or a.dados = '{}'::jsonb then
    return jsonb_build_object('error', 'origem_vazia');
  end if;
  if a.versao is distinct from p_versao_origem then
    return jsonb_build_object('error', 'conflito_origem');
  end if;
  if coalesce(b.versao, 0) is distinct from p_versao_destino then
    return jsonb_build_object('error', 'conflito_destino');
  end if;

  if b.numero is not null and b.dados <> '{}'::jsonb then
    update public.uti_leitos
       set dados = b.dados, saved_at = b.saved_at,
           versao = a.versao + 1, updated_at = now()
     where numero = p_origem;
    update public.uti_leitos
       set dados = a.dados, saved_at = a.saved_at,
           versao = b.versao + 1, updated_at = now()
     where numero = p_destino;
    return jsonb_build_object('ok', true, 'operacao', 'troca',
                              'origem', p_origem, 'destino', p_destino);
  end if;

  if b.numero is null then
    insert into public.uti_leitos(numero, dados, saved_at, versao, updated_at)
      values(p_destino, a.dados, a.saved_at, 1, now())
      on conflict (numero) do nothing;
    get diagnostics afetados = row_count;
    if afetados <> 1 then
      return jsonb_build_object('error', 'conflito_destino');
    end if;
  else
    update public.uti_leitos
       set dados = a.dados, saved_at = a.saved_at,
           versao = b.versao + 1, updated_at = now()
     where numero = p_destino;
  end if;
  delete from public.uti_leitos where numero = p_origem;
  return jsonb_build_object('ok', true, 'operacao', 'transferencia',
                            'origem', p_origem, 'destino', p_destino);
end
$function$;
