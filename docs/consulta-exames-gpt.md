# Consulta de exames com GPT na Premium

A consulta usa a `OPENAI_API_KEY` já utilizada pela discussão clínica. A discussão continua usando sua operação e modelo atuais. O navegador é executado pela Agents API da OpenAI, e as requisições do eClinic apenas iniciam, acompanham e encerram a tarefa.

O acesso exige sessão profissional, administrador e Premium no servidor, preservando a restrição institucional dos leitores anteriores. Abrir o leito ou o card não inicia consultas pagas. As buscas de laboratório, culturas e imagem são explícitas e independentes.

## Configuração

- `OPENAI_API_KEY`: chave de servidor com `api.agents.read`, `api.agents.write` e `api.responses.write`.
- `OPENAI_PORTAIS_MODEL`: opcional; padrão `gpt-6-astra`, conforme o guia de computer use consultado.
- `OPENAI_PORTAIS_LIMITE_CENTAVOS`: limite de consumo enviado à OpenAI por tarefa, em centavos de dólar; padrão 50, intervalo aceito de 1 a 200.
- Contas dos portais: mesmas variáveis `ECLINIC_LAB_{GUAMA|PINOTTI}_{USUARIO|SENHA}` e `ECLINIC_IMAGEM_{GUAMA|PINOTTI}_{USUARIO|SENHA}` já existentes.

As contas institucionais continuam disponíveis apenas em produção. Nenhuma credencial é enviada como mensagem ou resultado de ferramenta ao modelo. O usuário autoriza o domínio e o uso da conta configurada; os valores seguem exclusivamente pelo evento dedicado de autenticação da OpenAI. Código de verificação, senha nova e origens diferentes não são preenchidos.

## Recuperação e conferência

O marcador de tarefa fica em sessionStorage sem nome ou documento. O token assinado vincula sessão remota, autor, setor, leito, unidade, tipo e hash da identidade. Cada acompanhamento confere novamente o paciente salvo. Após resposta incerta, a interface recupera a mesma consulta por UUID e não cria outra automaticamente.

O navegador remoto trabalha durante as chamadas curtas de acompanhamento; não depende de manter um Chromium na função da Vercel. Há prazo de oito minutos no acompanhamento, limite de consumo no provedor e expiração por inatividade. O encerramento cancela a execução antes de excluir a sessão; exclusão em conflito é tentada novamente de forma limitada.

Documentos só chegam à revisão depois de conferir unidade, nome completo e nascimento em cabeçalho, datas identificadas como coleta/exame e ausência de datas futuras ou anteriores à admissão. Laudos preliminares não são tratados como finais. O parser do app continua produzindo os campos laboratoriais; culturas passam por revisão explícita de situação. Nenhum resultado é salvo automaticamente.

## Validação

- `node tests/consulta-exames-gpt.cjs`: contrato, permissões, identidade, datas, múltiplas coletas, credenciais, recuperação, limite e limpeza, com serviços externos simulados.
- `npx tsc --noEmit` e `npm run build`.
- Teste isolado na Vercel reutiliza a chave real, sem pacientes nem contas dos portais. `scripts/verificar-agentes-openai.mjs` só é chamado pelo build quando a mensagem do commit contém `[verificar-agentes]`. A trava em `/tmp` impede que processos do Next repitam a prova no mesmo build.
- Criar o navegador ou alcançar o pedido de autorização do domínio não comprova login ou leitura real de resultados. Estes dependem de validação autenticada nos portais.

O teste legado `tests/exames-imagem.cjs` já falha na revisão anterior `51adeb45`, ao procurar o botão “Salvar alterações”. Essa falha foi reproduzida em checkout separado; não foi alterada nesta implementação.

## Referências

- https://developers.openai.com/api/docs/guides/agents-api/quickstart
- https://developers.openai.com/api/docs/guides/agents-api/tools/computer-use
- https://developers.openai.com/api/docs/guides/agents-api/environments/openai-hosted
