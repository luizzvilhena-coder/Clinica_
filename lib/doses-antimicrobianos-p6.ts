import type {NomeAntiP6} from './catalogo-antimicrobianos-p6'
import type {Orientacao,Protocolo} from './ajuste-renal-atb-p6'

// As referências são específicas para a indicação, apresentação e modalidade.
// Sem correspondência, o registro continua disponível, sem dose sugerida.
const cripto={nome:'MS · HIV em adultos, módulo 2, quadro 21',url:'https://www.gov.br/aids/pt-br/central-de-conteudo/pcdts/copy_of_PCDT_HIV_Modulo_2_2024_eletrnicoISBN.pdf/%40%40display-file/file'}
const hcu={nome:'HC-UFMG · Infecções fúngicas invasivas, quadro 3',url:'https://www.gov.br/ebserh-/pt-br/hospitais-universitarios/regiao-sudeste/hc-ufmg/saude/protocolos-assistenciais-hc-ufmg-ebserh/PR_191_Manejo_infeccoes_fungicas_invasivas_CCIH_V01.pdf'}
const hpb={nome:'MS · PCDT Hepatite B',url:'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/svsa/hepatites/pcdt-da-hepatite-b/%40%40download/file'}
const hiv={nome:'MS · HIV em adultos, módulo 1, apêndice A',url:'https://www.gov.br/aids/pt-br/central-de-conteudo/pcdts/pcdt_hiv_modulo_1_2024.pdf/%40%40download/file'}
const esporo={nome:'MS · NT 20/2025, esporotricose',url:'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2025/nota-tecnica-no-20-2025-cgtm-dathi-svsa-ms.pdf'}
const bula=(titulo:string,url:string)=>({nome:'Bula BR · '+titulo,url})
const oral=(titulo:string,manutencao:string,nota?:string):Orientacao=>({titulo:'VO · '+titulo,manutencao,nota})
const sem=(fonte:Protocolo['fonte'],...regimes:Orientacao[]):Protocolo[]=>[{fonte,modos:{sem:regimes}}]
const diario=(titulo:string,mgKg:number,nota:string):Orientacao=>({titulo:'IV · '+titulo,manutencao:mgKg+' mg/kg por dia.',nota,porPeso:{mgKg,periodo:'por dia'}})
const meningite='HIV · Meningite criptocócica · Indução'
const riscoAnfo='Conferir apresentação e monitorar função renal, potássio e magnésio. Não intercambiar formulações.'
const riscoFigado='Revisar função hepática, interações e indicação. Não usar como recomendação de ajuste renal.'
const antiviralHIV=(posologia:string,recado='')=>sem(hiv,oral('HIV · Esquema de referência para adulto com função renal normal',posologia,
 'Revisar a TARV completa, histórico de resistência, interações e função renal. Não iniciar ou trocar componentes isoladamente. '+recado))
const etv=(grave:boolean):Orientacao=>({
 titulo:'VO · Hepatite B · '+(grave?'Cirrose Child B ou C':'Sem cirrose ou Child A'),
 faixas:[['≥50',grave?'1 mg por dia':'0,5 mg por dia'],['30–49',grave?'0,5 mg por dia ou 1 mg a cada 48 h':'0,5 mg a cada 48 h'],['10–29',grave?'1 mg a cada 72 h':'0,5 mg a cada 72 h'],['<10',grave?'0,5 mg a cada 72 h ou 1 mg a cada 5 a 7 dias':'0,5 mg a cada 5 a 7 dias']],
 nota:'Conferir exposição prévia à lamivudina e coinfecção pelo HIV. Ver restrições do PCDT.'
})
const reza:Orientacao={titulo:'IV · Candidíase invasiva',inicio:'400 mg uma vez no primeiro dia.',manutencao:'200 mg no dia 8 e depois uma vez por semana. Sem ajuste renal.',nota:'Intervalo semanal. Conferir data da última dose.'}
const rende:Orientacao={titulo:'IV · Covid-19 · Adultos com pelo menos 40 kg',inicio:'200 mg em dose única no primeiro dia.',manutencao:'100 mg uma vez ao dia a partir do segundo dia. Sem ajuste renal.',nota:'Conferir elegibilidade, suporte respiratório, duração conforme apresentação clínica e função hepática na bula.'}
const comprimidoCMV='Profilaxia de CMV pós-transplante renal · Comprimido de 450 mg'
const tdf='Hepatite B · TDF isolado'
const riscoTDF='O PCDT indica alternativa quando ClCr <60 mL/min. Verificar contraindicações e coinfecção pelo HIV. Não extrapolar para associações fixas ou TAF.'
const leter=(ciclo:boolean):Orientacao=>({
 titulo:'VO · Profilaxia de CMV após TCTH · '+(ciclo?'Com ciclosporina':'Sem ciclosporina'),
 faixas:[['>10',ciclo?'240 mg uma vez ao dia':'480 mg uma vez ao dia'],['≤10','Dados insuficientes. Não sugerir esquema.']],
 nota:'Conferir sorologia, período pós-transplante e interações. Evitar em disfunção hepática moderada com disfunção renal moderada a grave.'
})
const hcv={nome:'MS · PCDT Hepatite C, posologia dos antivirais',url:'https://lacen.saude.pr.gov.br/sites/lacen/arquivos_restritos/files/documento/2025-10/pcdt_da_hepatite_c.pdf#page=42'}
const esquemaHcv=(texto:string,fonte=hcv)=>sem(fonte,oral('Hepatite C · Adulto em esquema já selecionado',texto,
 'Confirmar indicação, duração, função renal, cirrose, tratamentos prévios e interações no protocolo vigente. Não iniciar um componente isolado.'))
export const esquemasAntiP6:Partial<Record<NomeAntiP6,Protocolo[]>>={
 'Anfotericina B lipossomal':[
   ...sem(cripto,diario(meningite,3,'Associar a flucitosina. Indução por pelo menos duas semanas. '+riscoAnfo)),
   ...sem(hcu,diario('Candidemia em não neutropênico · Alternativa',3,riscoAnfo)),
   ...sem(esporo,diario('Esporotricose disseminada ou extracutânea',5,'Reservar para indisponibilidade do complexo lipídico ou comprometimento do SNC, conforme a nota técnica. '+riscoAnfo)),
 ],
 'Anfotericina B complexo lipídico':[
   ...sem(cripto,diario(meningite,5,'Associar a flucitosina quando a formulação lipossomal estiver indisponível. '+riscoAnfo)),
   ...sem(esporo,diario('Esporotricose disseminada ou extracutânea',5,'Avaliar transição para itraconazol conforme resposta. '+riscoAnfo)),
 ],
 'Anfotericina B desoxicolato':sem(cripto,diario(meningite+' · Alternativa restrita',1,
   'Quando faltam as formulações lipídicas e a flucitosina, em associação com fluconazol conforme quadro 21. Aplicar medidas do apêndice C. '+riscoAnfo)),
 Griseofulvina:sem({nome:'Telessaúde · Dermatologia, seção 3.7.5',url:'https://telessaude.saude.ba.gov.br/wp-content/uploads/2022/03/INCoD-Telemed-TR007.2019.p-TELEDERMATOLOGIA-Protocolos-de-Conduta-Clinica-de-Doencas-Dermatologicas.pdf'},
  oral('Tinha do couro cabeludo · Comprimido de 500 mg','500 mg ao dia com refeição gordurosa por 2 a 3 meses.',riscoFigado)),
 Nistatina:sem({...cripto,nome:'MS · HIV em adultos, módulo 2, quadro 27'},
  oral('HIV · Candidíase orofaríngea · Suspensão oral','Bochechar e deglutir 5 mL, 4 a 5 vezes ao dia.','Alternativa tópica. Conferir concentração e apresentação. Não usar para doença invasiva.')),
 Flucitosina:sem(cripto,oral(meningite,'100 mg/kg no total diário, dividido em quatro tomadas com intervalo de 6 h.',
  'Somente em combinação, com função renal normal. Acúmulo em disfunção renal. Conferir níveis e hemograma antes de individualizar.')),
 Voriconazol:sem(bula('Vfend IV · Pfizer','https://www.pfizer.com.br/files/Vfend_IV_Profissional_de_Saude_37.pdf'),{
  titulo:'IV · Aspergilose invasiva · Adulto sem disfunção hepática',
  faixas:[['≥50','6 mg/kg por dose a cada 12 h no primeiro dia e 4 mg/kg por dose a cada 12 h a seguir.'],['<50','Priorizar via oral. O veículo IV pode se acumular. Avaliar risco e benefício antes de usar IV.']],
  nota:'Revisar interações, função hepática e monitorização de níveis.',porPeso:{mgKg:4,ataque:6,periodo:'a cada 12 h após o primeiro dia',periodoInicial:'a cada 12 h no primeiro dia',faixa:'≥50'}
 }),
 Isavuconazol:sem({nome:'Conitec · Relatório 745, mucormicose',url:'https://www.gov.br/conitec/pt-br/midias/relatorios/2022/20220728_relatorio_isavuconazol_mucormicose_final_745_2022.pdf'},{
  titulo:'VO ou IV · Mucormicose',inicio:'200 mg de isavuconazol a cada 8 h por seis doses.',
  manutencao:'200 mg por dia, iniciando 12 a 24 h após a última dose de ataque. Sem ajuste renal.',
  nota:'200 mg de isavuconazol correspondem a 372 mg do sulfato de isavuconazônio. Revisar interações.'
 }),
 Posaconazol:sem(bula('Noxafil suspensão · MSD','https://www.msd.com.br/wp-content/uploads/sites/86/2025/10/noxafil_pro.pdf'),
  oral('Suspensão 40 mg/mL · Profilaxia de infecção fúngica invasiva','200 mg (5 mL) três vezes ao dia. Sem ajuste renal.','Conferir alimentação e absorção. Não converter para comprimidos com esta tabela.'),
  oral('Suspensão 40 mg/mL · Candidíase orofaríngea ou esofágica refratária','400 mg (10 mL) duas vezes ao dia. Sem ajuste renal.','Conferir administração com alimentos na bula.')),
 Itraconazol:sem(esporo,oral('Esporotricose linfocutânea, cutânea fixa ou mucosa isolada','100 a 200 mg ao dia após refeição.',riscoFigado)),
 Terbinafina:sem(esporo,oral('Esporotricose linfocutânea, cutânea fixa ou mucosa isolada','250 a 500 mg uma vez ao dia.',riscoFigado)),
 Rezafungina:[{fonte:bula('Rezzayo','https://br.mundipharma.com/sites/mundi-pharma-brazil/files/2025-01/Rezzayo%20Bula%20Profissional.pdf'),modos:{sem:reza,hd:{...reza,horario:'Independe do horário da hemodiálise.'}}}],
 Fanciclovir:sem(bula('Fanciclovir · Zóster','https://www.farmacianacional.com.br/custom/content/themes/Shared/Bula/225358.pdf#page=4'),{
  titulo:'VO · Herpes-zóster · 7 dias',
  faixas:[['>60','500 mg a cada 8 h'],['40–59','500 mg a cada 12 h'],['20–39','500 mg a cada 24 h'],['<20','250 mg a cada 24 h']],
  nota:'A tabela não inclui ClCr de 60 mL/min. Confirmar o esquema se não houver faixa exata.'
 }),
 Valaciclovir:[{fonte:bula('Valtrex · GSK','https://br.gsk.com/media/acodp0d1/valtrex.pdf'),modos:{
  sem:[{titulo:'VO · Herpes-zóster · 7 dias',faixas:[['>30','1.000 mg a cada 8 h'],['15–30','1.000 mg a cada 12 h'],['<15','1.000 mg uma vez ao dia']]},
   {titulo:'VO · Herpes simples · Tratamento',faixas:[['≥15','500 mg a cada 12 h'],['<15','500 mg uma vez ao dia']]}],
  hd:[{...oral('Herpes-zóster','1.000 mg uma vez ao dia.'),horario:'Em dias de sessão, administrar após a hemodiálise.'},
   {...oral('Herpes simples · Tratamento','500 mg uma vez ao dia.'),horario:'Em dias de sessão, administrar após a hemodiálise.'}]
 }}],
 Valganciclovir:[{fonte:{nome:'SES-GO · Profilaxia de CMV',url:'https://goias.gov.br/saude/wp-content/uploads/sites/34/2019/05/portaria-no-336-d80.pdf'},modos:{
  sem:{titulo:'VO · '+comprimidoCMV,faixas:[['≥60','900 mg a cada 24 h'],['40–59','450 mg a cada 24 h'],['25–39','450 mg a cada 48 h'],['10–24','450 mg duas vezes por semana'],['<10','Comprimido não recomendado.']],nota:'Com alimentos. Ver critérios do transplante e monitorar hemograma. Não aplicar à indução.'},
  hd:{titulo:comprimidoCMV,nota:'Comprimido não recomendado em hemodiálise. Não fracionar para simular a solução.'}
 }}],
 Letermovir:sem(bula('Privymtra · MSD','https://www.msd.com.br/wp-content/uploads/sites/86/2024/07/privymtra_pro.pdf'),leter(false),leter(true)),
 Maribavir:sem(bula('Livtencity · Takeda','https://www.fastmedicamentos.com.br/wp-content/uploads/2024/09/Bula-Livtencity-Profissional.pdf'),oral('CMV pós-transplante refratário','400 mg a cada 12 h por oito semanas. Individualizar a duração.','Não associar a ganciclovir ou valganciclovir. Conferir resistência e interações. Sem esquema para doença renal terminal.')),
 Rendesivir:[{fonte:bula('Veklury · Gilead','https://www.gilead.com/-/media/files/pdfs/other/veklury_bula-profissional-de-saude.pdf'),modos:{sem:rende,hd:{...rende,horario:'O horário não depende da sessão de diálise.'}}}],
 'Nirmatrelvir/Ritonavir':sem({nome:'MS · Guia de nirmatrelvir/ritonavir, quadro 6',url:'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/c/covid-19/publicacoes-tecnicas/guias-e-planos/guia-para-uso-do-antiviral-nirmatrelvir-ritonavir-em-pacientes-com-covid-19-nao-hospitalizados-e-de-alto-risco'},{
  titulo:'VO · Covid-19 leve a moderada · Alto risco, não hospitalizado',indice:'TFGe em mL/min',
  faixas:[['≥60','300 mg + 100 mg a cada 12 h por 5 dias'],['30–<60','150 mg + 100 mg a cada 12 h por 5 dias'],['<30','Fora deste protocolo.']],
  nota:'Conferir início dos sintomas, interações graves e contraindicações. Primeiro valor para nirmatrelvir, segundo para ritonavir.'
 }),
 Entecavir:[{fonte:hpb,modos:{sem:[etv(false),etv(true)],hd:[false,true].map(g=>({titulo:etv(g).titulo+' · ClCr <10',manutencao:etv(g).faixas![3][1],horario:'Em dias de sessão, administrar após a hemodiálise.',nota:etv(g).nota}))}}],
 'Tenofovir desoproxila (TDF)':[ {fonte:hpb,modos:{
  sem:{titulo:'VO · '+tdf,faixas:[['≥50','300 mg por dia'],['30–49','300 mg a cada 48 h'],['10–29','300 mg a cada 72 a 96 h'],['<10','300 mg a cada 7 dias']],nota:riscoTDF},
  hd:{...oral(tdf+' · ClCr <10','300 mg a cada 7 dias.',riscoTDF),horario:'Nos dias de HD, programar a dose após a sessão.'}
 }}],
 'Tenofovir alafenamida (TAF)':sem(hpb,{titulo:'VO · Hepatite B · TAF isolado',faixas:[['≥15','25 mg uma vez ao dia'],['<15','Não recomendado sem HD pelo PCDT.']],nota:'Ver restrições para gestação, lactação e cirrose descompensada. Não extrapolar para TARV.'}),
 Daclatasvir:esquemaHcv('60 mg ao dia em associação. Verificar ajuste por interação, especialmente com antirretrovirais.'),
 Sofosbuvir:esquemaHcv('400 mg uma vez ao dia em associação.'),
 'Sofosbuvir/Velpatasvir':esquemaHcv('Um comprimido de 400 mg/100 mg ao dia.'),
 'Ledipasvir/Sofosbuvir':esquemaHcv('Um comprimido de 90 mg/400 mg ao dia.'),
 'Elbasvir/Grazoprevir':esquemaHcv('Um comprimido de 50 mg/100 mg ao dia. Conferir contraindicações hepáticas.'),
 'Glecaprevir/Pibrentasvir':esquemaHcv('Três comprimidos de 100 mg/40 mg em uma única tomada diária com alimento. Conferir contraindicações hepáticas.',bula('Maviret · AbbVie','https://www.abbvie.com.br/content/dam/abbvie-com2/br/documents/bula-maviret-para-o-profissional.pdf')),
 'Sofosbuvir/Velpatasvir/Voxilaprevir':esquemaHcv('Um comprimido de 400 mg/100 mg/100 mg ao dia com alimento. Conferir contraindicações hepáticas.',bula('Vosevi · Gilead','https://www.gilead.com/-/media/gileadcorpredesign/pdf/global-operations/brazil/vosevi_bula-paciente_jun2023.pdf')),
 Abacavir:antiviralHIV('300 mg a cada 12 h ou 600 mg ao dia.','Conferir HLA-B*57:01 e hipersensibilidade.'),
 Lamivudina:antiviralHIV('150 mg a cada 12 h ou 300 mg ao dia.'),
 Zidovudina:antiviralHIV('300 mg a cada 12 h.'),
 Efavirenz:antiviralHIV('600 mg uma vez ao dia.'),
 Etravirina:antiviralHIV('200 mg a cada 12 h.','Contraindicada com rifampicina.'),
 Raltegravir:antiviralHIV('400 mg a cada 12 h.','Conferir apresentação.'),
 Dolutegravir:antiviralHIV('50 mg ao dia na ausência de resistência à integrase e de indutores.','Consultar exceções para rifampicina, efavirenz e resistência.'),
 Atazanavir:antiviralHIV('300 mg com ritonavir 100 mg uma vez ao dia.','Contraindicado com rifampicina.'),
 Darunavir:antiviralHIV('Sem mutações para darunavir, 800 mg com ritonavir 100 mg uma vez ao dia.','Checar genotipagem. Contraindicado com rifampicina.'),
 'Tenofovir/Lamivudina (2 em 1)':antiviralHIV('TDF 300 mg + 3TC 300 mg uma vez ao dia.','É parte de um esquema.'),
 'Tenofovir/Lamivudina/Efavirenz (3 em 1)':antiviralHIV('300 mg + 300 mg + 600 mg uma vez ao dia.'),
 'Dolutegravir/Lamivudina (2 em 1)':antiviralHIV('50 mg + 300 mg uma vez ao dia.','Ver elegibilidade para terapia dupla e hepatite B.'),
 'Zidovudina/Lamivudina':antiviralHIV('300 mg + 150 mg a cada 12 h.'),
}
