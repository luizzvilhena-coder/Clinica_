# Condutas específicas — Premium

Consulta adulta por doença/condição, posicionada após Plano do plantão. O sumário do Tratado AMIB–SPCI 2025 orientou a seleção temática; o conteúdo é uma síntese autoral de diretrizes, consensos, protocolos institucionais e bulas, com fontes individuais. Não é reprodução do tratado nem protocolo oficial validado pela AMIB.

Cada entrada informa contexto, avaliação, condutas, medicamentos com indicação/dose/via/intervalo/preparo, contraindicações/ajustes e referências. Condições que exigem procedimentos ou tratamento etiológico não recebem um esquema farmacológico universal. Nomes equivalentes ficam na busca como aliases. Intoxicações são separadas por agente e cuidados paliativos por problema/sintoma.

Referências conferidas em 26/11/2026; a data identifica esta revisão, não atualização automática futura. Foram usadas fontes publicadas/finais; a atualização KDIGO AKI/AKD em preparação não foi tratada como diretriz final. Diferenças entre bula e uso por diretriz ou entre apresentações são explicitadas nas entradas. Dose e concentração de base/sal são distinguidas, assim como apresentações lipossomal/desoxicolato, via oral/parenteral e regimes de PCR/taquicardia com pulso e trombólise IAM/TEP.

As doses são referências para revisão médica, não prescrições individualizadas. Alergias, peso, função renal/hepática, gestação, interações, apresentação e compatibilidade precisam ser conferidos. Não há inclusão automática na prescrição nem alteração dos dados do paciente. Pacientes reconhecidos como pediátricos recebem orientação de uso de protocolos pediátricos.

O componente e o catálogo são carregados ao abrir a seção. A API usa a autenticação profissional existente, valida o cookie Premium e responde com `Cache-Control: private, no-store`; dados do catálogo não são importados no bundle público. Filtros e seleção são locais ao componente, evitando propagar digitação para o estado do prontuário.

Verificação: `node tests/condutas-especificas.cjs` cobre integridade do catálogo, campos/fontes, IDs, busca com siglas e acentos, menu condicionado ao Premium, renderização, barreira pediátrica e verificação real do cookie na API. `node tests/condutas-especificas-tipos.cjs` verifica tipos dos novos módulos. `npm run build` verifica a integração. Testes de software não equivalem a validação clínica prospectiva ou revisão farmacêutica institucional.
