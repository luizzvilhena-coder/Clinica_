# Revisão dos cards do Bundle — 01/12/2026

Base revisada: `285c6d3`. A análise considera os campos dos cards, seus subtópicos e as prévias do Bundle. As propostas desta auditoria foram implementadas na entrega seguinte, preservando BPS, profilaxias e os cálculos glicêmicos. Registros de execução ficam separados do plano, com confirmação e histórico.

## Alterações implementadas nesta revisão

- Prescrição: contenção de nomes e apresentações longas; ações inferiores com texto quebrável e altura adaptável, sem ampliar botões do restante do aplicativo.
- Ventilação: avaliação inicial de sincronia no próprio editor; consulta por tipo/modo; situação dos ajustes; impedimentos, BNM e contexto neurocrítico; resultado observado; parâmetros opcionais e selecionados conforme o contexto.
- Cálculo: direção baseada na consulta e novo valor calculado a partir de um passo confirmado do protocolo local. Não há passo universal de titulação para toda assincronia. A proposta não é gravada como valor observado.
- Persistência: sem atualização de parâmetros quando a revisão não inclui ajuste realizado e conferido; resultado não reavaliado não vira sincronia normal; histórico guarda decisão, motivo e reavaliação.

## Auditoria dos demais cards

| Card / subtópico | Já existe | Complemento implementado nesta entrega |
|---|---|---|
| Dieta / revisão nutricional | Via prescrita, progressão, vômitos, critérios de retorno da dieta zero, impedimentos, metas de energia/proteína, ofertas e plano | Diferenciar explicitamente oferta prescrita de administrada; registrar interrupção, motivo, duração e momento de retomar/reavaliar |
| Hidratação / revisão de fluidos | Peso, entradas/perdas, diurese, balanço, congestão, perdas insensíveis, urgência dialítica, meta e ajuste realizado | Comparação seriada antes/depois de intervenção, com horário, resposta urinária, perfusão e reavaliação da meta; reaproveitar campos atuais |
| Dor e sedação / BPS | Tabela, pontuação e confirmação BPS; RASS e meta; indicação de sedação profunda, revisão e justificativa | Preservado nesta etapa; não acrescentar outro editor nem repetir BPS |
| Despertar e TRE | Possibilidade de despertar, motivo de não realizar, elegibilidade, resultado e situação da via aérea | Horários de início/fim, modalidade/condições do teste, motivo de interrupção e programação de nova avaliação; não inferir extubação |
| Delirium e sono | CAM-ICU por plantão, regra de não avaliável, medidas preventivas e observação de sono | Para cada medida: realizada, não realizada ou impedida; plano diante do resultado e reavaliação, sem tratamento farmacológico automático |
| Profilaxias | Medicações atuais e revisão de critérios TEV/LAMG | Preservado; manter nomes compactos e critérios existentes |
| Mobilização (fora da revisão de VM) | IMS atual/alvo, manter/progredir/reduzir, atividade planejada e impedimentos | Atividade efetivamente realizada, IMS após sessão, resposta/tolerância e motivo de interrupção; não confundir meta com realização |
| Ventilação mecânica | Suporte, modo, parâmetros, sincronia/tipo, consulta e histórico | Fluxo guiado implementado nesta entrega; valores propostos continuam separados dos realizados |
| Dispositivos | Tipo, local, datas, indicação, manter/reavaliar/planejar retirada, funcionamento, curativo e programação por protocolo | Registrar ação realmente executada e horário/responsável; distinguir programação de retirada/troca de sua conclusão e refletir conclusão confirmada no card de origem |
| Antibióticos / revisão | Atuais/prévios, início/fim, culturas, manter/descalonar/trocar/suspender, revisão renal, duração, justificativa e ClCr | Foco/indicação por ATB, data objetiva da próxima revisão, decisão após nova cultura e confirmação de dose/intervalo efetivamente alterados; considerar modalidade de TRS e data da função renal |
| Controle glicêmico | Aferições, revisão por estabilidade, NPH e protocolo EV, confirmação e histórico | Preservado; não modificar os fluxos recém-ajustados |
| Cabeceira e posicionamento | Ângulo atual/alvo, finalidade, personalização e contraindicação/justificativa | Confirmar ângulo atingido após ajuste; motivo de não atingir e momento de reavaliar, sem escolher ângulo automaticamente por diagnóstico |
| Comunicação com família | Status, forma, contato/vínculo, horário, resumo, dúvidas/preferências e pendências | Estruturar responsável e previsão de retorno; registrar entendimento e resposta às pendências, reaproveitando o texto existente |

## Padrão proposto para os próximos cards

1. Situação atual, obtida do card de origem.
2. Meta/plano da revisão, sem presumir que foi executado.
3. Ação realizada, não realizada ou impossibilitada; motivo quando necessário.
4. Resposta observada e momento de reavaliar.
5. Confirmar mudança do dado clínico; manter histórico e separar rascunho, proposta e execução.

Não criar campos duplicados quando já houver equivalente. Não abrir todos os campos de uma vez: mostrar apenas os pertinentes ao resultado ou impedimento selecionado.

## Fontes usadas na revisão ventilatória

- [AMIB/SBPT — Orientações Práticas de Ventilação Mecânica 2024, tema 6](https://d1xe7tfg0uwul9.cloudfront.net/amib-portal/wp-content/uploads/2024/09/18120131/Orientacoes-Praticas-de-Ventilacao-Mecanica-Interativo-SET-17.pdf)
- [AARC — Patient–Ventilator Assessment 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11298231/)
- [ESICM — Ventilação em lesão cerebral aguda](https://pmc.ncbi.nlm.nih.gov/articles/PMC7655906/)

As fontes orientam avaliação, limites e direção de revisão. Um incremento numérico particular exige protocolo e avaliação individual; não foi criado um incremento padrão universal nem ajuste automático de sedativos ou BNM.


## Complementação aplicada em 01/12/2026

- Bundle removido do card principal e de sua lista de tópicos. O atalho Bundle concentra as revisões. Na UTI, os blocos antigos de Dieta/Hidratação, Profilaxias e Antibióticos não são reativados no painel principal; essa apresentação continua restrita aos setores que já a utilizavam.
- Dieta e hidratação têm rotas de edição e checagens independentes, sem duplicar conteúdo.
- Editores do atalho compartilham o padrão visual clínico do card principal e compensam o zoom do papel para usar a escala do app.
- Execução e resposta: dieta (oferta administrada/interrupções), fluidos (comparação seriada), TRE (condições/tempos), delirium (situação de cada medida), mobilização (atividade/IMS após/tolerância), ATB (foco/cultura/revisão/TRS/dose conferida), cabeceira (ângulo atingido) e família (responsável/retorno/entendimento).
- Confirmações de execução guardam uma cópia do registro por plantão e mantêm histórico ao editar os campos. Na cabeceira, confirmar ângulo realizado atualiza o dado de origem. Desfazer protege alterações posteriores.
- Dispositivos: programação permanece separada da execução; retirada confirmada atualiza a lista ativa e preserva data, hora, responsável e opção de desfazer.
- Seletores compartilhados oferecem estado vazio; Sim/Não pode voltar a sem resposta. Datas/horários e seletores nativos têm ação Limpar ao receber foco, com eventos normais de edição e autosave. Radios clínicos podem ser desmarcados ao repetir o clique.
- BPS, profilaxias e algoritmos de ajuste glicêmico foram mantidos; apenas os seletores glicêmicos podem voltar ao estado não avaliado.

A confirmação no formulário registra o dado no prontuário local e segue o salvamento normal do app; o indicador de sincronização continua sendo a referência para confirmação no banco.



## Correção do painel principal da UTI

Restauradas as condições originais dos três blocos antigos no card principal e na navegação lateral: não aparecem na UTI/UTI 2. Bundle permanece exclusivo do atalho, com seus editores, revisões e históricos preservados. O painel da Enfermaria mantém seus próprios blocos. Não houve mudança de fontes, cores, tamanhos ou componentes clínicos nesta correção.
