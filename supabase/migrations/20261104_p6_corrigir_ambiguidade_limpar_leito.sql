-- P6: evitar ambiguidade do RPC usado por DELETE /api/leito.
-- A assinatura de cinco parametros e a de seis parametros (com p_auditoria
-- DEFAULT NULL) concorriam na resolucao do PostgREST.
-- Preservar a funcao com auditoria; nao remover leitos nem historicos.
DROP FUNCTION IF EXISTS public.p6_arquivar_limpar_leito(integer, bigint, text, text, text);
