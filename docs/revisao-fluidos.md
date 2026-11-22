# Revisão de fluidos no Bundle de UTI

Em Dieta e Hidratação, revisão por plantão com dados persistidos em `bundleUtiP6.plantoes[chave].dados`, pelo autosave existente. Mostra referências de ingesta em 24h, diurese com seu intervalo, peso, BH e febre do prontuário. Esses valores são referências, sem misturar automaticamente períodos distintos.

O usuário informa entradas realmente administradas, diurese e outras perdas medidas no mesmo intervalo. Diurese = volume / peso / horas. O BH medido exclui perdas insensíveis. Uma estimativa opcional dessas perdas, acompanhada de método/justificativa, gera outro resultado explicitamente estimado. Campo vazio não equivale a zero. Não se aplica uma fórmula universal de aumento por febre nem se aumenta soro automaticamente por oligúria.

Inclui avaliação de congestão, perfusão, função renal/eletrólitos, perdas adicionais, plano e reavaliação. A estrutura segue avaliação global de entradas/perdas e estado volêmico da NICE CG174, especialmente 1.1.7, 1.2.2 e 1.5: https://www.nice.org.uk/guidance/cg174/chapter/recommendations e https://www.nice.org.uk/guidance/cg174/resources/algorithm-poster-set-pdf-191627821 . Não substitui o protocolo local de UTI.

`node tests/revisao-fluidos.cjs` verifica unidades, período, zero explícito, valores ausentes e separação entre BH medido e estimado.

## Atualização de integração e calculadora

Diurese e período são ligados ao suporte intensivo quando não há valor local editado. Campo apagado permanece vazio. Perdas são seleção múltipla, guardadas com separador `|`, preservando valores antigos. O laboratório mostra o último registro até a data do plantão; creatinina compara a data anterior, sem misturar valores de datas diferentes. Elevações recentes geram alerta para confirmar horários e critérios KDIGO, sem diagnóstico automático a partir de datas sem horário.

Perfusão, congestão, função renal e eletrólitos têm opções estruturadas. A sugestão de reavaliação muda com os achados; o plano editado só recebe a sugestão quando o profissional clica para usá-la. Não se sobrescreve texto clínico automaticamente.

A calculadora converte alvo de manutenção **definido pelo profissional** em volume no período (até 24h), desconta outros aportes planejados e inclui apenas reposição adicional explicitamente definida para perdas anormais. Não soma diurese/perdas usuais ao basal novamente. A conversão fica indisponível em oligúria, alerta renal, perfusão comprometida, congestão ou outra situação complexa. As referências gerais de 25–30 mL/kg/dia e 20–25 em pacientes que exigem menor aporte são da NICE CG174, não um protocolo automático de UTI.

Critérios de alerta renal: https://kdigo.org/wp-content/uploads/2018/02/KDIGO-Rome-Engelman-For-Release.pdf . Datas sem hora exigem confirmação clínica do intervalo de 48h/7 dias.
