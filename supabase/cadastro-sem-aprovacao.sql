-- Novos cadastros acessam normalmente. O proprietário pode restringir os setores depois.
alter table public.clinica_profissionais alter column setores_permitidos drop default;
update public.clinica_profissionais set setores_permitidos=null where setores_permitidos='{}'::text[];
