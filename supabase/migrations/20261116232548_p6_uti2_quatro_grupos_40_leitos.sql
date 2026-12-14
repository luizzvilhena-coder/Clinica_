alter table public.p6_setor_leitos
  drop constraint p6_setor_leitos_setor_check,
  add constraint p6_setor_leitos_setor_check check (setor in ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria'));

alter table public.p6_setor_historico
  drop constraint p6_setor_historico_setor_check,
  add constraint p6_setor_historico_setor_check check (setor in ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria'));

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
  if p_setor not in ('UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria')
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
$function$;

CREATE OR REPLACE FUNCTION public.p6_mover_setor(p_setor_origem text, p_numero_origem integer, p_setor_destino text, p_numero_destino integer, p_versao_origem bigint, p_versao_destino bigint, p_geracao bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE v_origem jsonb;v_destino jsonb;v_a bigint;v_b bigint;v_saved bigint;v_geracao bigint;
BEGIN
 IF p_setor_origem NOT IN ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria') OR p_setor_destino NOT IN ('UTI','UTI 2','UTI 2 - 301','UTI 2 - 302','UTI 2 - 321','UTI 2 - 322','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria')
 OR p_numero_origem NOT BETWEEN 1 AND 10 OR p_numero_destino NOT BETWEEN 1 AND 10
 OR (p_setor_origem=p_setor_destino AND p_numero_origem=p_numero_destino) THEN
   RETURN jsonb_build_object('error','setor_ou_leito_invalido');
 END IF;
 SELECT geracao INTO v_geracao FROM public.uti_painel_estado WHERE id=1 FOR SHARE;
 IF v_geracao IS DISTINCT FROM p_geracao THEN RETURN jsonb_build_object('error','painel_atualizado'); END IF;
 PERFORM pg_advisory_xact_lock(hashtext('p6_setor_transferir'));
 IF p_setor_origem='UTI' THEN
  SELECT dados,versao,saved_at INTO v_origem,v_a,v_saved FROM public.uti_leitos WHERE numero=p_numero_origem FOR UPDATE;
 ELSE
  SELECT dados,versao,saved_at INTO v_origem,v_a,v_saved FROM public.p6_setor_leitos
   WHERE setor=p_setor_origem AND numero=p_numero_origem FOR UPDATE;
 END IF;
 IF p_setor_destino='UTI' THEN
  SELECT dados,versao INTO v_destino,v_b FROM public.uti_leitos WHERE numero=p_numero_destino FOR UPDATE;
 ELSE
  SELECT dados,versao INTO v_destino,v_b FROM public.p6_setor_leitos
   WHERE setor=p_setor_destino AND numero=p_numero_destino FOR UPDATE;
 END IF;
 IF v_origem IS NULL OR v_origem='{}'::jsonb OR trim(coalesce(v_origem->>'nomeCompleto',''))='' THEN
   RETURN jsonb_build_object('error','origem_vazia');
 END IF;
 IF coalesce(v_a,0)<>p_versao_origem OR coalesce(v_b,0)<>p_versao_destino THEN
   RETURN jsonb_build_object('error','conflito_de_versao');
 END IF;
 IF v_destino IS NOT NULL AND coalesce(nullif(trim(v_destino->>'nomeCompleto'),''),nullif(trim(v_destino->>'iniciais'),''),nullif(trim(v_destino->>'diag'),'')) IS NOT NULL THEN
   RETURN jsonb_build_object('error','destino_ocupado');
 END IF;
 IF p_setor_destino='UTI' THEN
  INSERT INTO public.uti_leitos(numero,dados,saved_at,versao,updated_at)
    VALUES(p_numero_destino,v_origem,v_saved,coalesce(v_b,0)+1,now())
    ON CONFLICT(numero) DO UPDATE SET dados=excluded.dados,saved_at=excluded.saved_at,versao=excluded.versao,updated_at=now()
    WHERE uti_leitos.versao=coalesce(v_b,0);
 ELSE
  INSERT INTO public.p6_setor_leitos(setor,numero,dados,saved_at,versao,updated_at)
    VALUES(p_setor_destino,p_numero_destino,v_origem,v_saved,coalesce(v_b,0)+1,now())
    ON CONFLICT(setor,numero) DO UPDATE SET dados=excluded.dados,saved_at=excluded.saved_at,versao=excluded.versao,updated_at=now()
    WHERE p6_setor_leitos.versao=coalesce(v_b,0);
 END IF;
 IF NOT FOUND THEN RETURN jsonb_build_object('error','conflito_de_versao'); END IF;
 IF p_setor_origem='UTI' THEN
   DELETE FROM public.uti_leitos WHERE numero=p_numero_origem;
 ELSE
   UPDATE public.p6_setor_leitos SET dados='{}'::jsonb,versao=v_a+1,updated_at=now()
   WHERE setor=p_setor_origem AND numero=p_numero_origem;
 END IF;
 RETURN jsonb_build_object('ok',true,'origemSetor',p_setor_origem,'destinoSetor',p_setor_destino,'operacao','transferencia');
END $function$;
