-- Administração vinculada à conta confirmada do proprietário.
-- Cadastros existentes preservam o acesso até a revisão; novos aguardam liberação.
alter table public.clinica_profissionais add column if not exists administrador boolean not null default false;
alter table public.clinica_profissionais add column if not exists setores_permitidos text[];
alter table public.clinica_profissionais alter column setores_permitidos set default '{}'::text[];
update public.clinica_profissionais set administrador=true where id in (select id from auth.users where lower(email)='luizzvilhena@gmail.com' and email_confirmed_at is not null);
-- Alterações somente por rotas de servidor autenticadas como administrador.
revoke insert, update, delete on public.clinica_profissionais from anon, authenticated;
