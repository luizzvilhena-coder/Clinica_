-- Uma única leitura para o cron. Só o serviço recebe os estados da fila.
-- O prontuário, a identidade serializada, os resultados e as sessões ficam no banco.
create or replace function public.p6_triagem_exames()
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
with meta as (
  select dados->>'hospital' as hospital, dados#>'{__p6PortaisServidor,contas}' as contas
  from public.uti_painel_metadados where id = 1
), leitos as (
  select 'UTI'::text as setor, numero, dados from public.uti_leitos
  union all
  select setor, numero, dados from public.p6_setor_leitos
), ocupados as materialized (
  -- A mesma chave de identidadePortal. Uma troca de paciente invalida os
  -- horários do anterior mesmo que o número do leito não tenha mudado.
  select l.setor, l.numero, d."examesAutomaticosP6" as exames,
         d."labHistory" as historico, d."gasometriasP6" as gasos,
         array_to_json(array[
           upper(btrim(regexp_replace(regexp_replace(normalize(d."nomeCompleto", NFD),
             U&'[\0300-\036f]', '', 'g'), '[[:space:]]+', ' ', 'g'))),
           d."dataNascimento", coalesce(d.prontuario,''), coalesce(d."admissaoHospital",'')
         ])::text as identidade
  from leitos l
  cross join lateral jsonb_to_record(case when jsonb_typeof(l.dados)='object' then l.dados end) as d(
    "nomeCompleto" text, "dataNascimento" text, prontuario text, "admissaoHospital" text,
    "examesAutomaticosP6" jsonb, "labHistory" jsonb, "gasometriasP6" jsonb
  )
  where nullif(btrim(d."nomeCompleto"),'') is not null
), consultas as (
  select o.*, t.tipo, case when o.exames->t.tipo->>'identidade' = o.identidade
    then o.exames->t.tipo end as c
  from ocupados o cross join (values ('laboratorio'),('imagem')) t(tipo)
)
select jsonb_build_object(
  'hospital', (select hospital from meta),
  'bloqueios', coalesce((
    select jsonb_object_agg(k, greatest(coalesce((v->>'ate')::bigint,0),coalesce((v->>'tentarEm')::bigint,0)))
    from jsonb_each((select contas from meta where jsonb_typeof(contas)='object')) e(k,v)
    where greatest(coalesce((v->>'ate')::bigint,0),coalesce((v->>'tentarEm')::bigint,0))
      > extract(epoch from statement_timestamp()) * 1000
  ), '{}'::jsonb),
  'fila', coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'setor', setor, 'numero', numero, 'tipo', tipo,
    'unidade', c->>'unidade', 'unidadeConsultada', c->>'unidadeConsultada',
    'estado', c->>'estado', 'prioridade', c->'prioridade',
    'solicitadoEm', c->'solicitadoEm', 'terminadoEm', c->'terminadoEm',
    'tentarEm', c->'tentarEm', 'versaoLeitor', c->'versaoLeitor',
    'semConta', nullif(c->>'aviso' = 'A conta deste hospital ainda não está configurada.', false),
    -- Sinal conservador. A regra completa de equivalência continua no importador
    -- do P6, inclusive para valores com outra grafia e coletas consolidadas.
    'reconciliar', case when tipo='laboratorio' and c#>'{laboratorio,0}' is not null then exists (
      select 1 from jsonb_array_elements(c->'laboratorio') b
      where not exists (
        select 1 from jsonb_array_elements_text(case when jsonb_typeof(b->'pendencias')='array' then b->'pendencias' end) p
        where p not like '% (contagem absoluta)'
      ) and (
        (b->'values' <> '{}'::jsonb and not exists (
          select 1 from jsonb_array_elements(case when jsonb_typeof(historico)='array' then historico end) h
          cross join lateral jsonb_array_elements(case when h#>'{partesColeta,0}' is not null
            then h->'partesColeta' else jsonb_build_array(h) end) painel
          where h->>'date'=b->>'date' and painel->>'date'=b->>'date'
            and painel->>'id'=b->>'id' and (painel->'values') @> (b->'values')
            and coalesce(painel->>'horaColeta','')=coalesce(b->>'horaColeta','')
            and (coalesce(b->>'horaColeta','')='' or h->>'horaColeta'=b->>'horaColeta')
        )) or exists (
          select 1 from jsonb_array_elements(case when jsonb_typeof(b->'gasometrias')='array' then b->'gasometrias' end) with ordinality g(item,idx)
          where not exists (
            select 1 from jsonb_array_elements(case when jsonb_typeof(gasos)='array' then gasos end) salvo
            where salvo->>'id'=coalesce(nullif(item->>'id',''),(b->>'id')||':gaso:'||(idx-1))
              and salvo->>'data'=b->>'date'
              and coalesce(salvo->>'horaColeta','')=coalesce(b->>'horaColeta','')
              and salvo->'tipo' is not distinct from item->'tipo'
              and salvo->'valores' is not distinct from item->'valores'
              and salvo->'complementares' is not distinct from item->'complementares'
          )
        )
      )
    ) end
  ))), '[]'::jsonb)
) from consultas
$$;

revoke all on function public.p6_triagem_exames() from public, anon, authenticated;
grant execute on function public.p6_triagem_exames() to service_role;
