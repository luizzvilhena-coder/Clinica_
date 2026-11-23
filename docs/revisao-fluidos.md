# Revisão de fluidos no Bundle de UTI

Em Dieta e Hidratação, revisão por plantão com dados persistidos em `bundleUtiP6.plantoes[chave].dados`, pelo autosave existente. Mostra referências de ingesta em 24h, diurese com seu intervalo, peso, BH e febre do prontuário. Esses valores são referências, sem misturar automaticamente períodos distintos.

O usuário informa entradas realmente administradas, diurese e outras perdas medidas no mesmo intervalo. Diurese = volume / peso / horas. O BH medido exclui perdas insensíveis. Uma estimativa opcional dessas perdas, acompanhada de método/justificativa, gera outro resultado explicitamente estimado. Campo vazio não equivale a zero. Não se aplica uma fórmula universal de aumento por febre nem se aumenta soro automaticamente por oligúria.

Inclui avaliação de congestão, perfusão, função renal/eletrólitos, perdas adicionais, plano e reavaliação. A estrutura segue avaliação global de entradas/perdas e estado volêmico da NICE CG174, especialmente 1.1.7, 1.2.2 e 1.5: https://www.nice.org.uk/guidance/cg174/chapter/recommendations e https://www.nice.org.uk/guidance/cg174/resources/algorithm-poster-set-pdf-191627821 . Não substitui o protocolo local de UTI.

`node tests/revisao-fluidos.cjs` verifica unidades, período, zero explícito, valores ausentes e separação entre BH medido e estimado.

## Atualização de integração e calculadora

Diurese e período são ligados ao suporte intensivo quando não há valor local editado. Campo apagado permanece vazio. Perdas são seleção múltipla, guardadas com separador `|`, preservando valores antigos. O laboratório mostra o último registro até a data do plantão; creatinina compara a data anterior, sem misturar valores de datas diferentes. Elevações recentes geram alerta para confirmar horários e critérios KDIGO, sem diagnóstico automático a partir de datas sem horário.

Perfusão, congestão, função renal e eletrólitos têm opções estruturadas. A sugestão de reavaliação muda com os achados; o plano editado só recebe a sugestão quando o profissional clica para usá-la. Não se sobrescreve texto clínico automaticamente.

A calculadora converte alvo de manutenção **definido pelo profissional** em volume no período (até 24h), desconta outros aportes planejados e inclui apenas reposição adicional explicitamente definida para perdas anormais. Não soma diurese/perdas usuais ao basal novamente. A conversão aritmética continua visível em situações complexas, identificada como simulação com alertas separados; não equivale à indicação de volume. As referências gerais de 25–30 mL/kg/dia e 20–25 em pacientes que exigem menor aporte são da NICE CG174, não um protocolo automático de UTI.

Critérios de alerta renal: https://kdigo.org/wp-content/uploads/2018/02/KDIGO-Rome-Engelman-For-Release.pdf . Datas sem hora exigem confirmação clínica do intervalo de 48h/7 dias.


## Otimização da hidratação

- Entradas por total manual ou soma de seis categorias, sem somar os dois modos. Itens vazios ficam pendentes; botão permite zerar os não utilizados. Volumes prescritos/planejados não entram como administrados.
- Peso registrado já preenche cálculo. Referências 20/25/30 mL/kg/dia mostram volumes e vazões; seleção explícita preenche alvo. Peso de cálculo editável e alvo total alternativo para individualização/restrição.
- Período do planejamento separado do observado. Restante EV = máximo de zero e alvo + reposição anormal definida − outros aportes planejados. Excedente exibido, sem vazão negativa. Perdas habituais não são somadas novamente à manutenção.
- Avaliação estruturada de perfusão, congestão, fase hemodinâmica, responsividade dinâmica, função renal, eletrólitos e resposta ao diurético. Congestão estável permite sugerir considerar diurético; hipoperfusão com congestão pede avaliação imediata. Hipoperfusão responsiva sem congestão permite considerar reposição monitorizada. Oligúria isolada não dispara nenhuma delas. Não define dose de diurético, bolus nem altera a prescrição.
- Plano só é copiado ao texto por ação explícita; campos usam autosave por plantão. Próxima reavaliação é registro textual, sem promessa de notificação.

Referências adicionais verificadas:
- SSC 2026, avaliação dinâmica e remoção ativa após ressuscitação: https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026
- NICE NG148 1.5.3–1.5.8, diuréticos não tratam IRA em si e sobrecarga refratária demanda avaliação de suporte renal: https://www.nice.org.uk/guidance/ng148/chapter/Recommendations

## Compactação solicitada

Perdas adicionais em duas colunas; marcadores ! vermelhos antes de Perdas adicionais e Complementar avaliação. Referências de peso em três colunas de mesma largura; alvo/outros aportes/reposição na mesma linha em telas com espaço. Textos de ajuda e banners de aviso removidos a pedido; resultados clínicos e cálculos continuam disponíveis, sem alterar prescrição.
