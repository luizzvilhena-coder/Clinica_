-- Arquiva e libera exatamente a versão revisada pelo usuário, na mesma transação.
create or replace function public.p6_liberar_leito_sincronizado(
 p_numero integer,p_geracao bigint,p_versao bigint,
 p_hospital text default '',p_data text default '',p_turno text default ''
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_geracao bigint;v_versao bigint;v_dados jsonb;v_historico uuid;
begin
 if p_numero not between 1 and 10 or p_versao is null or p_versao<0 then
  return jsonb_build_object('error','leito_ou_versao_invalida');
 end if;
 select geracao into v_geracao from public.uti_painel_estado where id=1 for share;
 if v_geracao is distinct from p_geracao then return jsonb_build_object('error','painel_atualizado');end if;
 select dados,versao into v_dados,v_versao from public.uti_leitos where numero=p_numero for update;
 if v_dados is null then return jsonb_build_object('ok',true,'versao',0,'geracao',v_geracao);end if;
 if v_versao is distinct from p_versao then return jsonb_build_object('error','conflito');end if;
 if v_dados='{}'::jsonb then return jsonb_build_object('ok',true,'versao',v_versao,'geracao',v_geracao);end if;

 if coalesce(trim(v_dados->>'nomeCompleto'),'')<>'' then
    v_historico:=public.p6_guardar_historico(p_numero,v_dados,p_hospital,p_data,p_turno);
 end if;
 update public.uti_leitos set dados='{}'::jsonb,versao=v_versao+1,saved_at=(extract(epoch from clock_timestamp())*1000)::bigint,updated_at=clock_timestamp() where numero=p_numero;
 return jsonb_build_object('ok',true,'versao',v_versao+1,'geracao',v_geracao,'historico_id',v_historico);
end;
$$;
revoke all on function public.p6_liberar_leito_sincronizado(integer,bigint,bigint,text,text,text) from public,anon,authenticated;
grant execute on function public.p6_liberar_leito_sincronizado(integer,bigint,bigint,text,text,text) to service_role;
