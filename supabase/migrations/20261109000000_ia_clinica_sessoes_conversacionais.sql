alter table public.discussoes_clinicas_ia
  add column if not exists sessao_id uuid,
  add column if not exists rodada integer not null default 1,
  add column if not exists resposta_medico text;

create index if not exists discussoes_clinicas_ia_sessao_idx
  on public.discussoes_clinicas_ia (paciente_chave, sessao_id, rodada, criado_em desc)
  where sessao_id is not null;
