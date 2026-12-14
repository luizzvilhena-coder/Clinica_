# Interface clínica — 23/11/2026

O contrato visual das áreas de conteúdo está em `app/clinical-ui.css`, na
camada `p6-interface`. Ela precede as regras históricas `p6-central-padrao`
para que controles equivalentes deixem de disputar tamanhos e cores.

`usePadraoSubcards` aplica a classe `p6-clinical-ui` ao conteúdo dos leitos,
barras laterais e janelas comuns. O resumo dividido, seus editores e a evolução
móvel conservam suas métricas compactas, proporcionais ao zoom. Cabeçalhos do
aplicativo e do leito e a navegação inferior não recebem essa classe.

## Hierarquia e comportamento

- Cards brancos, bordas azuis e pré-visualizações azuis nas barras laterais.
- Títulos principais maiores; subtópicos seguem a proporção de 85%.
- Mesmos campos, ações primárias, secundárias, exclusões e ícones em todos
  os formulários. Os botões de navegação e as escolhas Sim/Não mantêm sua
  geometria e seu estado selecionado.
- O contrato não força `display` com `!important`: ações específicas do PC
  continuam ocultas no celular, e conteúdo colapsado permanece fechado.
- Valores dos sinais vitais continuam mais leves que seus títulos. Setas de
  mínima/máxima e alertas clínicos conservam suas cores.
- A margem entre um tópico aberto e seu conteúdo continua presente, sem
  separadores duplicados. Não se adicionou rolagem automática.
- No PC, a fonte da evolução aumentou exatamente 15%: de 6 para 6,9 px no
  resumo dividido e de 0,672 para 0,7728 rem no editor do prontuário, antes
  do fator de fonte. Tablet e celular conservam a fonte da evolução.
- Os botões Editar, Ampliar e Gerar evolução no resumo mantêm os tamanhos
  anteriores ao contrato visual; o aumento é exclusivo do texto da evolução.

## Consulta da evolução na prescrição

O botão **Última evolução salva** exibe o documento do próprio paciente em
um campo somente para leitura, com opção de copiar. A fonte é a mesma do
editor de evolução: documento com salvamento automático ou, na ausência
dele, o registro mais recente entre os históricos estruturado e legado.
Nenhum texto é inserido nos itens da prescrição e nenhum estado global de
outro paciente é utilizado.

## Verificação

Compilação de produção e testes específicos da consulta e do contrato visual.
Também foram exercitados edição dos cards de resumo, evolução, bundle,
escalas neurológicas, pendências, critérios, histórico de instrumentos,
condutas e exames de imagem.

A prévia gerenciada não iniciou: o serviço passou `--host` e `--strictPort`,
opções não suportadas pelo comando `next dev` do projeto. A validação visual
interativa não pôde ser concluída nesse ambiente.

Três verificações existentes também permanecem bloqueadas: a simulação de
salvamento automático não fornece `usePremium`; a simulação de sincronização
não define `somenteLeitura`; e o teste de documentos não encontra o modelo
`public/formularios/antimicrobiano-humberto-editavel.pdf` no ambiente local.
