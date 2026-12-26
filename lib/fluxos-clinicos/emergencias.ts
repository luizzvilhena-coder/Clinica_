import { adicional, alerta, decisao as d, fonte, passo } from './modelo'

const avci = fonte('AHA/ASA · AVC isquêmico agudo','https://doi.org/10.1161/STR.0000000000000513','2026')
const avch = fonte('AHA/ASA · hemorragia intracerebral espontânea','https://professional.heart.org/en/science-news/2026-guideline-for-the-management-of-spontaneous-intracerebral-hemorrhage/top-things-to-know','2026')
const imagem = 'TC de crânio sem contraste imediatamente. Glicemia, PA, uso e última dose de anticoagulante, hemograma e coagulação conforme contexto. Angio-TC se suspeita de oclusão de grande vaso.'
const im = 'Adrenalina IM 0,5 mg (0,5 mL da apresentação 1 mg/mL) na face anterolateral da coxa. Repetir após 5 min se persistir comprometimento de via aérea, respiração ou circulação.'
export const emergencias=[
 adicional({id:'anafilaxia',passos:[
  passo('Reconhecer sem esperar urticária','Início súbito com edema de via aérea, broncoespasmo, hipóxia ou hipotensão após possível gatilho. Chamar ajuda, retirar gatilho e avaliar ABC. Alterações de pele podem faltar.',
   'Comprometimento de via aérea, respiração ou circulação compatível?',['Sim, com pulso',2],['Somente sinais cutâneos, sem repercussão ABC',3],['Parada ou ausência de pulso',6]),
  alerta('Adrenalina imediatamente',[im,'Deitar e evitar que se levante. Ajustar posição se dispneia ou gestação. Oxigênio, monitor, acesso IV e cristaloide rápido se choque, reavaliando resposta. Antecipar via aérea difícil.'],
   'Após as doses adequadas, como estão via aérea, respiração e circulação?',['Recuperou',4],['Sem melhora após duas doses IM',5],['Parada',6]),
  passo('Observar progressão','Reavaliar ABC continuamente. Tratar sintomas cutâneos após estabilização. Se surgirem sinais sistêmicos compatíveis, adrenalina IM imediata.',
   'Evoluiu com comprometimento ABC?',['Sim, com pulso',2],['Não',4]),
  passo('Vigiar reação bifásica','Definir observação após resolução pelo risco, prolongada se grave, doses múltiplas ou acesso difícil a socorro. Registrar gatilho, orientar retorno, prevenção e encaminhamento para alergologia.'),
  alerta('Anafilaxia refratária','Acionar UTI/anestesia. Preparar adrenalina IV em infusão titulada por equipe experiente com bomba e monitorização contínua. Manter doses IM a cada 5 min enquanto persistir comprometimento até infusão efetiva. Repor volume, revisar via aérea e gatilho. Evitar bolus IV com pulso.'),
  alerta('Parada cardiorrespiratória','Iniciar RCP, desfibrilar se indicado e seguir protocolo de PCR com adrenalina IV/IO. Não confiar na absorção IM durante parada.')
 ]},'Anafilaxia e choque anafilático','Choque e circulação',['adrenalina','epinefrina','alergia'],'Reação sistêmica de instalação rápida.',
 ['Diagnóstico clínico. Monitorar PA, SpO₂ e ECG. Triptase pode apoiar investigação após iniciar tratamento, sem atrasar adrenalina.'],
 ['Anti-histamínico e corticoide não substituem adrenalina. Confirmar concentração, via e presença de pulso.'],
 [fonte('RCUK · circunstâncias especiais','https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines','2025'),fonte('RCUK · anafilaxia e refratariedade','https://www.resus.org.uk/sites/default/files/2021-05/Emergency%20Treatment%20of%20Anaphylaxis%20May%202021_0.pdf','2021')],
 [{nome:'Adrenalina com pulso',via:'IM na coxa',dose:'0,5 mg no adulto',intervalo:'Reavaliar em 5 min e repetir se necessário.',diluicao:'0,5 mL da solução 1 mg/mL para uso IM.',observacoes:'Não confundir com concentração ou dose de PCR.'}]),
 adicional({id:'avc-isquemico',passos:[
  passo('Código AVC agora','Definir último momento bem, ABC, glicemia, NIHSS e déficit incapacitante. Corrigir hipoglicemia e ativar rede de AVC. Não reduzir PA indiscriminadamente em AVC indiferenciado.',
   'Resultado da neuroimagem inicial?',['Hemorragia',2],['Sem sangue, déficit incapacitante até 4,5 h',3],['Horário incerto ou janela estendida',4],['Déficit não incapacitante ou transitório',5]),
  alerta('Mudar para via hemorrágica','Suspender via trombolítica. Acionar neurologia, avaliar anticoagulação e diferenciar hemorragia intraparenquimatosa de subaracnóidea. Abrir o fluxo correspondente.'),
  alerta('Avaliar trombólise imediatamente','Checar contraindicações, PA e anticoagulação pelo protocolo de reperfusão. Se elegível, tratar sem atraso por exames avançados desnecessários. Investigar oclusão de grande vaso em paralelo.',
   'Há suspeita ou confirmação de oclusão tratável?',['Sim',6],['Não',7]),
  passo('Selecionar por imagem e tempo','Revisar TC, angio-TC e imagem avançada com a equipe. Em selecionados, considerar trombólise guiada por imagem ao despertar ou entre 4,5–9 h. Avaliar trombectomia em paralelo.',
   'Oclusão potencialmente tratável?',['Sim',6],['Não',7]),
  passo('Estratificar risco e etiologia','Não usar NIHSS baixo isoladamente para excluir incapacidade. Na ausência de déficit incapacitante, avaliar antiagregação conforme etiologia e risco após excluir hemorragia, e investigar AIT ou mimetizadores.'),
  alerta('Acionar centro de trombectomia','Encaminhar imediatamente. Pacientes selecionados podem se beneficiar até 24 h conforme vaso, imagem e quadro clínico. Não aguardar resposta à trombólise para transferir.',
   'Após reperfusão ou avaliação especializada',['Monitorar',7]),
  passo('Unidade de AVC','Monitorar PA, glicose e exame neurológico. Avaliar deglutição antes da via oral. Se trombólise, seguir monitorização e imagem de controle antes de antitrombóticos. Piora súbita → TC imediata e protocolo de complicações.')
 ]},'AVC isquêmico e déficit focal agudo','Neurologia',['AVCi','AIT','trombólise','trombectomia','derrame'],'Déficit neurológico focal súbito.',[imagem],['TC inicial sem sangue não confirma isquemia. Elegibilidade para reperfusão exige protocolo completo e equipe de AVC.'],[avci,avch]),
 adicional(d('avc-hemorragico','Via aérea, neurocirurgia e controle de PA titulado. Na hemorragia espontânea leve a moderada em até 6 h e PAS inicial 140–220, AHA 2026 propõe PAS 130–140 em 30–60 min. Se >220 ou grave, individualizar com cautela.','Uso relevante de anticoagulante?','Suspender e reverter imediatamente pelo agente. Antagonista de vitamina K → complexo protrombínico e vitamina K IV. Dabigatrana → idarucizumabe. Anti-Xa → seguir protocolo de reversão da instituição.','Rever plaquetas, coagulopatia e causa vascular. Não transfundir plaquetas de rotina por uso de antiagregante.','Há piora de consciência, hidrocefalia, compressão de tronco ou expansão?','TC urgente e neurocirurgia para drenagem ou evacuação conforme localização e efeito de massa. Tratar hipertensão intracraniana.','Vigiar neurologia e PA em unidade especializada. Repetir imagem conforme risco de expansão e investigar etiologia.'),'Hemorragia intracerebral espontânea','Neurologia',['AVCh','AVC hemorrágico','hematoma intraparenquimatoso'],'Hemorragia intraparenquimatosa espontânea já confirmada em imagem.',[imagem],['Metas de PA específicas para esse diagnóstico. Não transpor para AVC isquêmico, trauma ou hemorragia subaracnóidea.'],[avch])
]
