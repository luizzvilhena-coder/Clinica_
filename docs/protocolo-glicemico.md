# Acompanhamento da manutenção de insulina EV

Implementado no Bundle de UTI do P6. Não altera o PSM Roberto Macedo.

## Origem e unidades

A matriz é a transcrição da **Tabela 2 — Ajuste da Velocidade de Infusão (Manutenção)** da foto enviada pelo usuário em 22/11/2026. SHA-256 do original: `bb882fe8d7b52e99fb40672ee6a9d210a1183e528a4d5dadd36beff650f0779e`. A imagem gerada em proporção 4:3 não é fonte clínica. Não se atribui esta tabela à AMIB nem se substituem células por protocolos semelhantes encontrados na internet.

As colunas são a glicemia anterior; as linhas, a atual. Células mescladas foram expandidas em 56 combinações. Os incrementos/decrementos absolutos são em **UI/h**, e prevalece a maior mudança entre porcentagem e valor absoluto. A vazão final em mL/h é a dose final em UI/h dividida pela concentração preparada em UI/mL. Uma redução que excede a dose atual resulta em zero e exige revisão; nunca resulta em vazão negativa.

O aplicativo mostra a tabela transcrita para conferência. A foto original contém elementos privados de uma chamada e não é publicada no repositório.

## Fluxo e registro

1. Confirmar adequação ao caso adulto, em manutenção EV, sem CAD/EHH ou gestação, e conferir preparo, aporte nutricional e condições clínicas.
2. Registrar glicemia e horário, concentração e vazão já definida pelo médico. A foto não define início ou bolus; não se infere uma dose inicial da manutenção.
3. Na aferição seguinte, informar nova glicemia. Mostrar separadamente a regra, dose/vazão calculadas e vazão confirmada como aplicada. Divergência exige justificativa.
4. Guardar os registros por sessão dentro do estado do paciente, com concentração, doses, horários de aferição/registro, profissional, observação e próxima aferição. Usa o autosave existente; não exige migração de banco.

A janela operacional de 45–90 minutos é uma **restrição do software para não extrapolar a tabela horária**, não uma recomendação da foto. Fora dela ou após mudança de preparo, pede-se nova base clínica sem ajuste pela matriz. Regras de pausa continuam sendo mostradas imediatamente. Uma mudança de preparo não apaga a dose prévia em UI/h, mas exige nova base revisada.

## Pausa e rechecagem

- Regra da foto abaixo de 100 mg/dL: pausa, 20 mL de glicose 50% EV, reavaliação em 30 minutos, repetição até atingir ≥140 e retomada a 50% da dose anterior à pausa, mediante avaliação assistencial.
- Adaptação explícita para glicemia abaixo de 70: alerta de tratamento imediato e rechecagem em **15 minutos**; não aguardar o aplicativo. Referência: ADA, *Diabetes Care in the Hospital: Standards of Care in Diabetes—2026*, https://doi.org/10.2337/dc26-S016.
- Durante a pausa, o registro exige vazão zero; não sugere retomada abaixo de 140. A retomada usa a dose efetivamente em uso antes da pausa, não metade de zero nem metade de uma recomendação que não foi aplicada. Sem essa informação, não calcula retomada.
- Acompanhamento encerrado preserva histórico e encerra avisos; não controla nem desliga a bomba.

## Avisos e limites

A próxima aferição é ancorada ao horário da medida: usualmente 60 minutos; pausa 30; hipoglicemia abaixo de 70, 15. O aviso é recalculado ao recarregar, focar a janela e voltar à aba, além da atualização a cada 15 segundos. Mostra o leito e permite abrir seu Bundle. Quando o resumo está aberto, o aviso aparece acima do modal.

Os avisos são **internos ao aplicativo**. Não há push, alarme de sistema ou garantia de emissão com navegador fechado/suspenso. O aplicativo não controla a bomba nem substitui monitorização assistencial.

Monitorização horária durante insulina EV, maior frequência em instabilidade/hipoglicemia e atenção à origem da amostra são compatíveis com a diretriz da SBD: https://diretriz.diabetes.org.br/hiperglicemia-hospitalar-no-paciente-critico/. A matriz específica continua sendo a foto do usuário.

## Validação

`node tests/protocolo-glicemico.cjs`: 112 exemplos da matriz em duas doses, limites, conversão UI/h↔mL/h, dados inválidos, pausa/retomada, mudanças de concentração, horários, recarga e registros concorrentes.

`node tests/protocolo-glicemico-interacoes.cjs`: registro pela interface, aferição vencida por leito, próxima medida, justificativa de vazão divergente, histórico e encerramento.

## Valores iniciais editáveis

Concentração padrão: 1 UI/mL, equivalente a 100 UI em volume **final** de 100 mL; preserva concentração já registrada no acompanhamento e campos alterados pelo usuário. A conversão inicial oferece coeficiente editável de 0,1 UI/kg/h, descrito no guia SBD de 2020 para pacientes críticos com hiperglicemia persistente (https://diabetes.org.br/covid-19/guia-de-bolso-abordagem-da-hiperglicemia-hospitalar-em-pacientes-criticos-e-nao-criticos-com-ou-sem-diabetes-previo-durante-a-pandemia-da-covid-19/). Não é atribuído à tabela de manutenção enviada pelo usuário nem apresentado como dose universal. Mantém exigência de medida recente, confirmação de hiperglicemia persistente, contexto e protocolo definido antes do resultado de início. A diretriz SBD 2026 reforça protocolo padronizado e adaptação ao cenário: https://diretriz.diabetes.org.br/hiperglicemia-hospitalar-no-paciente-critico/ . Exemplo matemático: 65 kg × 0,1 UI/kg/h = 6,5 UI/h; com 1 UI/mL, 6,5 mL/h.
