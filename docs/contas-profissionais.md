# Contas profissionais e receituário

O Supabase Auth administra e-mail, confirmação, senha e recuperação. A senha atual do aplicativo é validada pelo servidor uma vez no cadastro. O perfil com nome completo, nome de exibição, CRM/UF e nascimento fica em clinica_profissionais, com CPF/CNS opcionais. A idade é calculada. A identificação de autoria vem da sessão validada, não do nome no navegador. A auditoria registra operação, tabela, chave, campos alterados e responsável. Receituários emitidos preservam o médico original no PDF e no histórico.

## Ativação do e-mail

No projeto Supabase jplebrgimtulhspayxxc, em Authentication > Email Templates, inclua `{{ .Token }}` nos modelos de confirmação e Magic Link para exibir o código. A tela também aceita o link de confirmação copiado do e-mail padrão. Para cadastrar e-mails externos à equipe do projeto, configure SMTP próprio: o remetente de testes do Supabase tem restrições de destinatários e limites de envio. A entrega não foi verificada nesta implementação porque a autenticação do painel ficou bloqueada.

Após validar o recebimento do código e concluir a primeira conta, configure PROFESSIONAL_AUTH_ENABLED=true na Vercel para exigir contas individuais. Até lá, Acesso atual por senha permanece disponível. Apenas visualização mantém a senha compartilhada e não permite gravar. O cadastro individual também aparece enquanto o acesso atual está habilitado. A senha de contas fica somente no Supabase Auth.

Os PDFs identificam o médico e reservam assinatura/carimbo manual; não utilizam certificado digital. O receituário tem duas vias A4 e conserva o texto completo, paginando cada via quando necessário. Datas são editáveis. Os cabeçalhos disponíveis são Mário Pinotti e Dr. Humberto Maradei Pereira.

Verificação rápida: node tests/contas-receituario.cjs e npm run build. RLS e auditoria foram conferidas no banco, com inserção sintética em transação revertida. A migração do segundo banco (Macedo) foi recusada; nele foi alterada apenas a rolagem.
