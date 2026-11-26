# Refinamento dirigido pelo tratado — 26/11/2026

Base publicada: `9ba8e54c0b16058ffaaf381c43782e2d998df636`.

Mantidas as 139 entradas e as medicações anteriormente cadastradas. Esta etapa complementou 51 entradas com 73 linhas farmacológicas adicionais (188 → 261 linhas; não são 73 moléculas distintas). O preparo do fentanil foi detalhado sem alterar sua dose anterior. Foram acrescentados critérios, vias, intervalos, preparos, contraindicações, ajustes e referências somente onde houve lacunas pertinentes.

| Grupo | Entradas existentes | Com complementos clínicos | Novas linhas farmacológicas |
|---|---:|---:|---:|
| Cardiorrespiratório | 21 | 8 | 15 |
| Renal e endócrino | 22 | 9 | 10 |
| Neuro e trauma | 21 | 7 | 9 |
| Infecções | 24 | 12 | 22 |
| Digestivo, hemato e obstétrico | 28 | 8 | 9 |
| Intoxicações e paliativos | 23 | 7 | 8 |

## Leitura e critérios

O exemplar fornecido do Tratado AMIB–SPCI 2025 foi usado para comparação dirigida de trechos terapêuticos, não como atualização automática de diretriz ou reprodução integral. A paginação impressa corresponde à página do PDF menos 34. As entradas refinadas identificam capítulos e páginas nas referências bibliográficas; os links bibliográficos remetem ao catálogo da AMIB, não à distribuição do PDF.

Foram extraídos trechos pertinentes dos capítulos de choque/cardiorrespiratório (38–43 e 47–54), renal/endócrino (69–71 e 81–83), neuro/trauma (74, 76, 77, 79, 87, 99 e 102), infecções (104, 105, 109, 110, 112, 120, 121, 123–125 e 129), digestivo/hemato/obstétrico (55–64 e 132–139) e dor/toxicologia/paliativos (141, 147, 163 e 166). Dentro desses capítulos a seleção se concentrou em tratamento e quadros farmacológicos, sem leitura integral do livro ou inclusão de capítulos de monitorização, gestão e introduções.

As novas doses e preparos foram confrontados com fontes primárias atuais: diretrizes AHA/RCUK, NIH/IDSA, consensos endócrinos, EAPC, bulas e protocolos públicos específicos. Diferenças de unidade/posologia ou recomendações antigas observadas no tratado não foram copiadas automaticamente. Por exemplo, foram preservados os regimes atuais de octreotida, primaquina, soroterapia e diagnóstico/tratamento de HRS-AKI. Nem todo tópico revisto precisava de novo medicamento.

Não foram criadas doenças adicionais nem alterados layout, autenticação, prescrição ou dados dos pacientes. As alternativas aparecem condicionadas à situação clínica; não constituem combinação automática. Os limites já descritos na consulta continuam aplicáveis: uso adulto, revisão médica e conferência farmacêutica da apresentação e compatibilidade disponíveis.

## Verificação

- Comparação por ID e por nome de medicamento contra a versão publicada: nenhuma entrada ou medicação anterior removida; detalhado apenas o preparo existente do fentanil.
- Catálogo, fontes, busca, renderização, proteção Premium e barreira pediátrica: `node tests/condutas-especificas.cjs`.
- Tipos dos módulos: `node tests/condutas-especificas-tipos.cjs`.
- Integração de produção: `npm run build`.

Esses testes verificam o software e a integridade dos dados; não equivalem a validação clínica prospectiva ou homologação pela AMIB.
