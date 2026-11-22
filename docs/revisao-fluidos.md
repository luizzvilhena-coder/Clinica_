# Revisão de fluidos no Bundle de UTI

Em Dieta e Hidratação, revisão por plantão com dados persistidos em `bundleUtiP6.plantoes[chave].dados`, pelo autosave existente. Mostra referências de ingesta em 24h, diurese com seu intervalo, peso, BH e febre do prontuário. Esses valores são referências, sem misturar automaticamente períodos distintos.

O usuário informa entradas realmente administradas, diurese e outras perdas medidas no mesmo intervalo. Diurese = volume / peso / horas. O BH medido exclui perdas insensíveis. Uma estimativa opcional dessas perdas, acompanhada de método/justificativa, gera outro resultado explicitamente estimado. Campo vazio não equivale a zero. Não se aplica uma fórmula universal de aumento por febre nem se aumenta soro automaticamente por oligúria.

Inclui avaliação de congestão, perfusão, função renal/eletrólitos, perdas adicionais, plano e reavaliação. A estrutura segue avaliação global de entradas/perdas e estado volêmico da NICE CG174, especialmente 1.1.7, 1.2.2 e 1.5: https://www.nice.org.uk/guidance/cg174/chapter/recommendations e https://www.nice.org.uk/guidance/cg174/resources/algorithm-poster-set-pdf-191627821 . Não substitui o protocolo local de UTI.

`node tests/revisao-fluidos.cjs` verifica unidades, período, zero explícito, valores ausentes e separação entre BH medido e estimado.
