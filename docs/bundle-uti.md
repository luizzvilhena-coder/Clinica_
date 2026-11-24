# Bundle de UTI

Implementação aprovada em 22/11/2026 para os setores UTI do Clínica P6; não habilitada no PSM Roberto Macedo. O grupo mantém a ordem atual do painel e usa as classes de cards/subcards já existentes e a mesma paleta azul. A prévia é parte da área clicável dos cards; a correção do toque também se aplica ao Macedo.

## Persistência e compatibilidade

Dieta/hidratação e profilaxias mantêm seus campos de `LeitoState`; as âncoras 6 e 9 passam para dentro do bundle, sem criar outra cópia dos valores. Metas de sedação, despertar/TRE, revisão de antibióticos e dispositivos continuam em `p6Integracoes`; CAM-ICU continua em `camIcu`. Glasgow/RASS, bombas e exame neurológico permanecem no suporte intensivo.

`bundleUtiP6` acrescenta checagens e dados por data/turno, contatos identificados e planejamento de cuidados por ID de dispositivo. O JSON é sincronizado pelo fluxo existente de autosave do prontuário, com controle de versão; nenhuma tabela ou migração é necessária. Trocar de dia/turno inicia checagens vazias e preserva os plantões anteriores. Checagem não é preenchida automaticamente pela presença de um valor.

Contato familiar pode ser editado e novos contatos podem ser acrescentados sem apagar os anteriores. Ausência de visita não gera pendência de comunicação automaticamente. O autor registrado é o último profissional que alterou aquele contato.

## Regras clínicas e limites

- Sedação profunda exige justificativa para contar a avaliação como concluída; opioide em bomba não seleciona automaticamente RASS nem troca Glasgow.
- CAM-ICU usa o avaliador existente; a checagem exige resultado do mesmo dia e turno. Não avaliável é distinto de negativo.
- TRE não registra extubação pela mera tolerância ao teste.
- Dispositivos sem datas ou protocolo não recebem prazos presumidos. A programação exige tipo de ação, intervalo inteiro, data de referência e protocolo. CVC e SVD não possuem prazo universal de troca preventiva. Dispositivos legados podem ser trazidos explicitamente para revisão, sem duplicar os já integrados.
- Glicemia mínima/máxima não é tratada como glicemia atual. A conversão aritmética de peso, dose definida e concentração fica visível independentemente do preenchimento clínico, com lista das condições que ainda impedem seu uso no acompanhamento. Copiar a vazão exige medida identificada e recente (até 1 h), confirmação de hiperglicemia persistente e contexto habitual da UTI; exclui suspeita de CAD/EHH. Alterar os dados do cálculo invalida a cópia anterior. O sistema não escolhe dose inicial, prescreve ou inicia bomba automaticamente.
- A ferramenta de hipoglicemia distingue via oral segura/permitida de restrição de via oral e converte gramas e concentração para volume; não determina automaticamente dose EV, velocidade ou acesso.
- Posicionamento mantém ângulo numérico nos campos existentes; não infere 15° pelo diagnóstico de AVC.

## Fontes

- SCCM, ICU Liberation ABCDEF: https://www.sccm.org/clinical-resources/iculiberation-home/abcdef-bundles
- Vincent/Hatton, FAST HUGS BID, Crit Care Med 2009, DOI 10.1097/CCM.0b013e3181aabc29.
- SCCM, controle glicêmico 2024: https://sccm.org/clinical-resources/guidelines/guidelines/guidelines-on-glycemic-control-for-critically-ill
- ADA, Diabetes Care in the Hospital 2026: https://doi.org/10.2337/dc26-s016
- CDC, cateteres intravasculares: https://www.cdc.gov/infection-control/hcp/intravascular-catheter-related-infections/summary-recommendations.html
- CDC, CAUTI: https://www.cdc.gov/infection-control/hcp/cauti/summary-of-recommendations.html
- IMS, ACI 2025: https://aci.health.nsw.gov.au/__data/assets/pdf_file/0005/239783/ACI-Physical-activity-critically-ill-patients.pdf
- Neurocritical Care, edema cerebral: https://www.neurocriticalcare.org/Portals/0/Docs/Resources/Cook2020_Article_GuidelinesForTheAcuteTreatment.pdf
- SHEA/IDSA/APIC, prevenção PAV 2022: https://doi.org/10.1017/ice.2022.88

## Verificação

`node tests/bundle-uti.cjs` cobre checagem por plantão, campos obrigatórios, histórico, CAM-ICU, IMS zero, datas e conversões. `node tests/bundle-interacoes.cjs` cobre atualização do estado, múltiplos contatos, preservação de campos, âncoras e ativação pelo toque na prévia. Não substitui inspeção visual em dispositivos reais.

## Revisão dos fluxos e da visualização — 23/11/2026

- Todos os disclosures do bundle começam fechados. O acordeão compara o ancestral `details` mais próximo, sem tratar wrappers de componentes como níveis diferentes. Abrir um fecha os pares e seus descendentes; fechar um pai também fecha seus filhos. Os valores preenchidos permanecem no estado e no autosave existente.
- A glicemia tem três etapas: avaliação/conversão inicial, acompanhamento horário e hipoglicemia. A revisão da hidratação tem quatro: balanço do período, perfusão/congestão/laboratório, manutenção/aportes e plano/reavaliação.
- Resultados e campos pendentes ficam na etapa que os calcula. As checagens do plantão ficam recolhidas ao final de cada tópico; medidas preventivas do delirium têm um card próprio.
- A primeira medida pode vir do prontuário apenas com data e horário identificados. Após o registro, a próxima aferição começa vazia. Uma referência sem horário não recebe o horário atual automaticamente.
- Balanço medido e diurese por peso têm pendências independentes. Perdas reais e aportes não são presumidos como zero. Atalhos explícitos preenchem zero; o atalho de aportes preserva valores já informados.
- Peso, diurese, período, laboratório, regras de manutenção da tabela e horários de rechecagem mantêm as fontes e regras existentes. A referência NICE CG174 para manutenção permanece em https://www.nice.org.uk/guidance/cg174/chapter/Recommendations.

`node tests/bundle-fluxos.cjs` cobre acordeão entre wrappers e em profundidade, estrutura recolhida, resultados/pendências, atalhos explícitos, persistência de campos, cópia consciente da conversão, pareamento da medida com o horário e nova aferição vazia.
