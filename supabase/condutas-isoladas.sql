-- A origem de cada edição é conferida no banco. Versões anteriores ficam
-- ligadas ao mesmo paciente, sem alterar o texto clínico recebido.
create or replace function public.proteger_condutas_p6()
returns trigger language plpgsql security invoker set search_path='' as $$
declare
 setor_atual text; anterior jsonb; atual jsonb; origem jsonb; historico jsonb; registro jsonb;
begin
 setor_atual:=case when tg_table_name='p6_setor_leitos' then to_jsonb(new)->>'setor' when tg_table_name='rm_leitos' then 'Sala Vermelha' else 'UTI' end;
 anterior:=jsonb_build_array(upper(btrim(coalesce(nullif(old.dados->>'nomeCompleto',''),old.dados->>'iniciais',''))),upper(btrim(coalesce(old.dados->>'dataNascimento',''))),upper(btrim(coalesce(old.dados->>'prontuario',''))),upper(btrim(coalesce(old.dados->>'admissaoHospital',''))));
 atual:=jsonb_build_array(upper(btrim(coalesce(nullif(new.dados->>'nomeCompleto',''),new.dados->>'iniciais',''))),upper(btrim(coalesce(new.dados->>'dataNascimento',''))),upper(btrim(coalesce(new.dados->>'prontuario',''))),upper(btrim(coalesce(new.dados->>'admissaoHospital',''))));
 if new.dados='{}'::jsonb or anterior is distinct from atual then
  new.dados:=new.dados-'_historicoCondutasP6';
  return new;
 end if;
 historico:=case when jsonb_typeof(old.dados->'_historicoCondutasP6')='array' then old.dados->'_historicoCondutasP6' else '[]'::jsonb end;
 if coalesce(old.dados->'condutas','[]'::jsonb) is distinct from coalesce(new.dados->'condutas','[]'::jsonb) then
  origem:=new.dados->'_edicaoCondutasP6';
  if coalesce(origem->>'nonce','') !~ '^[0-9a-f-]{36}$'
     or origem->>'nonce' is not distinct from old.dados#>>'{_edicaoCondutasP6,nonce}'
     or origem#>'{contexto,paciente}' is distinct from atual
     or origem#>>'{contexto,numero}' is distinct from new.numero::text
     or origem#>>'{contexto,setor}' is distinct from setor_atual then
    raise exception 'Atualize a página para salvar condutas com proteção por paciente. A gravação não foi aplicada.';
  end if;
  registro:=jsonb_build_object('numero',old.numero,'setor',setor_atual,'em',(extract(epoch from clock_timestamp())*1000)::bigint,'paciente',jsonb_build_object('nomeCompleto',old.dados->>'nomeCompleto','iniciais',old.dados->>'iniciais','dataNascimento',old.dados->>'dataNascimento','prontuario',old.dados->>'prontuario','admissaoHospital',old.dados->>'admissaoHospital'),'condutas',coalesce(old.dados->'condutas','[]'::jsonb));
  historico:=historico||jsonb_build_array(registro);
  select coalesce(jsonb_agg(valor order by ordem),'[]'::jsonb) into historico from jsonb_array_elements(historico) with ordinality as itens(valor,ordem) where ordem>greatest(jsonb_array_length(historico)-20,0);
 else
  if old.dados ? '_edicaoCondutasP6' then new.dados:=jsonb_set(new.dados,'{_edicaoCondutasP6}',old.dados->'_edicaoCondutasP6');end if;
 end if;
 if jsonb_array_length(historico)>0 then new.dados:=jsonb_set(new.dados,'{_historicoCondutasP6}',historico);else new.dados:=new.dados-'_historicoCondutasP6';end if;
 return new;
end;
$$;
revoke all on function public.proteger_condutas_p6() from public,anon,authenticated;
grant execute on function public.proteger_condutas_p6() to service_role;
drop trigger if exists proteger_condutas_p6 on public.uti_leitos;
create trigger proteger_condutas_p6 before update on public.uti_leitos for each row execute function public.proteger_condutas_p6();
drop trigger if exists proteger_condutas_p6 on public.p6_setor_leitos;
create trigger proteger_condutas_p6 before update on public.p6_setor_leitos for each row execute function public.proteger_condutas_p6();
