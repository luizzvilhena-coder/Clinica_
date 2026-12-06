/** Reprodução vetorial do modelo indicado pelo usuário (duas faces), sem o aviso de verso.
 * Fonte de layout: https://www.scribd.com/document/841400460/Guia-de-Referencia-e-Contra-Referencia
 * Não certifica vigência institucional; nenhuma regra clínica é aplicada.
 */
export const REFERENCIA_W=595.28,REFERENCIA_H=841.89
export const FONTE_REFERENCIA_BELEM='https://www.scribd.com/document/841400460/Guia-de-Referencia-e-Contra-Referencia'
export type CampoReferenciaBelem={key:string;label:string;page:number;x:number;y:number;w:number;h:number;grupo:string;multi?:boolean;data?:boolean}
export type TextoReferenciaBelem={text:string;x:number;y:number;size:number;w:number;center?:boolean;bold?:boolean;vertical?:boolean}
export type CaixaReferenciaBelem={x:number;y:number;w:number;h:number;dashed?:boolean}
export const CAIXAS_REFERENCIA_BELEM:CaixaReferenciaBelem[][]=[[],[]]
export const TEXTOS_REFERENCIA_BELEM:TextoReferenciaBelem[][]=[[],[]]
export const CAMPOS_REFERENCIA_BELEM:CampoReferenciaBelem[]=[]
function caixa(p:number,x:number,y:number,w:number,h:number){CAIXAS_REFERENCIA_BELEM[p].push({x,y,w,h})}
function texto(p:number,text:string,x:number,y:number,w:number,size=8,center=false,bold=false){TEXTOS_REFERENCIA_BELEM[p].push({text,x,y,w,size,center,bold})}
function titulo(p:number,text:string,x:number,y:number,w:number,size=8){texto(p,text,x,y,w,size,true)}
function campo(p:number,key:string,label:string,x:number,y:number,w:number,h:number,grupo:string,multi=false,data=false){CAMPOS_REFERENCIA_BELEM.push({page:p,key,label,x,y,w,h,grupo,multi,data})}
function bloco(p:number,key:string,label:string,x:number,y:number,w:number,h:number,grupo:string,multi=true){caixa(p,x,y,w,h);texto(p,label,x+7,y+8,w-14);campo(p,key,label,x+5,y+(h<30?10:12),w-10,h-(h<30?10:16),grupo,multi)}
// Frente: referência e contrarreferência, com a linha de separação do modelo.
caixa(0,31,6,526,795);caixa(0,51,18,491,46);caixa(0,292,18,187,46);caixa(0,479,18,63,46)
texto(0,'SUS',62,45,48,22,false,true);texto(0,'Sistema Único de Saúde',57,56,58,5.8)
texto(0,'PREFEITURA MUNICIPAL DE BELÉM',120,33,170,8)
texto(0,'SISTEMA ÚNICO DE SAÚDE',120,42,170,8)
texto(0,'SECRETARIA MUNICIPAL DE SAÚDE',120,51,170,8)
titulo(0,'GUIA DE REFERÊNCIA /',299,39,173,13);titulo(0,'CONTRA REFERÊNCIA',299,55,173,13)
titulo(0,'DATA',480,30,61);campo(0,'data','Data da ficha',482,38,57,20,'Referência',false,true)
titulo(0,'REFERÊNCIA',245,73,100)
titulo(0,'De Unidade',51,80,241);titulo(0,'Para Unidade',292,80,250)
bloco(0,'origemTipo','Tipo',51,85,53,20,'Referência',false);bloco(0,'origem','Localidade/Município',104,85,188,20,'Referência',false)
bloco(0,'destinoTipo','Tipo',292,85,39,20,'Referência',false);bloco(0,'destino','Município / Estab. de Saúde',331,85,118,20,'Referência',false);bloco(0,'prontuario','Matrícula',449,85,93,20,'Referência',false)
caixa(0,51,113,491,71);titulo(0,'IDENTIFICAÇÃO',235,116,125)
texto(0,'Nome',58,128,200);campo(0,'paciente','Nome do paciente',56,132,236,18,'Identificação')
caixa(0,294,130,94,23);titulo(0,'Sexo',300,128,40);caixa(0,392,130,54,23);titulo(0,'Idade',395,128,46);campo(0,'idade','Idade (anos)',396,134,28,15,'Identificação');texto(0,'Anos',426,145,18)
caixa(0,450,130,92,23);titulo(0,'Ocupação',453,128,83);campo(0,'ocupacao','Ocupação',454,134,84,15,'Identificação')
texto(0,'Endereço Completo',58,163,200);campo(0,'endereco','Endereço completo',56,167,481,13,'Identificação')
caixa(0,51,192,491,35);titulo(0,'RESPONSÁVEL',256,192,110);texto(0,'Nome',58,205,170);campo(0,'responsavel','Nome do responsável',56,209,177,14,'Responsável')
caixa(0,238,198,101,29);titulo(0,'Grau de Parentesco',241,202,95);campo(0,'parentesco','Grau de parentesco',242,209,93,14,'Responsável')
caixa(0,353,198,189,29);texto(0,'Endereço',357,203,150);campo(0,'enderecoResponsavel','Endereço do responsável',357,209,181,14,'Responsável')
caixa(0,51,233,491,35);titulo(0,'MOTIVO DO ENCAMINHAMENTO',213,236,168);campo(0,'motivo','Motivo do encaminhamento',56,241,481,23,'Referência',true)
CAIXAS_REFERENCIA_BELEM[0].push({x:31,y:273,w:526,h:8,dashed:true})
caixa(0,51,283,491,31);titulo(0,'CONTRA REFERÊNCIA',188,284,150);texto(0,'Nome',58,298,350);campo(0,'pacienteContra','Nome na contrarreferência',56,301,389,10,'Contrarreferência')
caixa(0,449,283,93,31);titulo(0,'MATRÍCULA',450,284,91);campo(0,'matriculaContra','Matrícula na contrarreferência',453,294,85,16,'Contrarreferência')
bloco(0,'contraOrigemTipo','Tipo',51,320,56,40,'Contrarreferência',false);bloco(0,'contraOrigem','Município/Estab. de Saúde',107,320,194,40,'Contrarreferência',false)
bloco(0,'contraDestinoTipo','Tipo',301,320,39,40,'Contrarreferência',false);bloco(0,'retorno','Município/Localidade',340,320,135,40,'Contrarreferência',false)
caixa(0,475,320,67,40);titulo(0,'Entrada',477,325,63);texto(0,'Data',479,339,20);campo(0,'entradaData','Data de entrada',499,330,39,13,'Contrarreferência',false,true);texto(0,'Hora',479,353,20);campo(0,'entradaHora','Hora de entrada',499,344,39,12,'Contrarreferência')
bloco(0,'examesComplementares','Exames Complementares Realizados',51,371,491,75,'Contrarreferência')
bloco(0,'diagnosticoDefinitivo','Diagnóstico Definitivo',51,451,204,84,'Contrarreferência');bloco(0,'conduta','Tratamento Instituído',255,451,287,84,'Contrarreferência')
bloco(0,'intercorrencias','Intercorrências',51,541,491,82,'Contrarreferência');bloco(0,'orientacoes','Sugestão p/Continuidade do Tratamento',51,629,491,91,'Contrarreferência')
bloco(0,'preenchidoPor','Responsável pelo Preenchimento',51,727,491,37,'Assinatura');texto(0,'Assinatura / Carimbo',238,758,150,8,true)
TEXTOS_REFERENCIA_BELEM[0].push({text:'PREENCHIMENTO EXCLUSIVO DA UNIDADE',x:41,y:267,w:251,size:7,vertical:true},{text:'PREENCHIMENTO EXCLUSIVO DA UNIDADE DE REFERÊNCIA',x:41,y:720,w:352,size:7,vertical:true},{text:'2ª VIA – UNIDADE DE ORIGEM',x:552,y:720,w:230,size:7,vertical:true})
// Segunda face: o cabeçalho começa diretamente pelo nome da guia.
texto(1,'GUIA DE REFERÊNCIA/CONTRA REFERÊNCIA',80,23,470,8)
caixa(1,44,29,532,687);caixa(1,55,53,515,61);titulo(1,'DADOS CLÍNICOS',255,59,125)
bloco(1,'queixa','Queixa Principal',55,70,129,44,'Dados clínicos');bloco(1,'tempoDoenca','Tempo da Doença (dias)',184,70,84,44,'Dados clínicos',false);bloco(1,'inicioData','Data Início',273,70,82,44,'Dados clínicos',false)
caixa(1,360,70,64,44);titulo(1,'Forma Início',360,69,64);caixa(1,429,70,55,44);titulo(1,'Evolução',429,69,55);caixa(1,489,70,81,44);titulo(1,'Hist. de Contágio',489,69,81)
caixa(1,55,124,515,72);titulo(1,'RESUMO CLÍNICO',263,124,110);campo(1,'resumoClinico','Resumo clínico',60,129,505,21,'Dados clínicos',true)
titulo(1,'IMPRESSÃO DIAGNÓSTICA',245,155,145);campo(1,'impressaoDiagnostica','Impressão diagnóstica',60,160,505,32,'Dados clínicos',true)
bloco(1,'examesRealizados','EXAMES REALIZADOS',55,206,515,25,'Dados clínicos')
caixa(1,55,233,515,43);texto(1,'RESPONSÁVEL PELO RECONHECIMENTO',68,233,220);campo(1,'reconhecimento','Responsável pelo reconhecimento',63,241,490,16,'Assinatura');texto(1,'Assinatura / Carimbo',277,269,150,8,true)
caixa(1,55,292,515,410);caixa(1,66,301,493,27);titulo(1,'INTERNAÇÃO',67,318,491)
for(const [x,w,label,key] of [[66,78,'DATA','internacaoData'],[144,48,'HORA','internacaoHora'],[192,69,'CLÍNICA','clinica'],[261,50,'Nº LEITO','leito']] as const){caixa(1,x,335,w,40);titulo(1,label,x,348,w);campo(1,key,'Internação — '+label,x+3,355,w-6,16,'Internação',false,key==='internacaoData')}
caixa(1,311,335,248,40);titulo(1,'ALTA',353,346,125);texto(1,'CONDIÇÕES',318,358,65);campo(1,'altaCondicoes','Condições da alta',317,362,175,10,'Internação');texto(1,'DATA',514,349,34);campo(1,'altaData','Data da alta',504,354,51,18,'Internação',false,true)
bloco(1,'observacoes','Observações',66,375,493,80,'Internação');bloco(1,'naoInformado','Não Informado',66,455,493,78,'Internação')
caixa(1,66,541,493,152);texto(1,'Assinaturas',80,557,100);campo(1,'assinaturaPaciente','Identificação do paciente ou responsável pela assinatura',93,638,178,22,'Assinatura');campo(1,'assinaturaPreenchimento','Identificação do responsável pelo preenchimento',308,638,215,22,'Assinatura')
texto(1,'PACIENTE OU RESPONSÁVEL',103,681,175,8,true);texto(1,'RESPONSÁVEL PELO PREENCHIMENTO',307,681,224,8,true)
export const MARCAS_REFERENCIA_BELEM=[
 {key:'sexo',value:'M',label:'Masc.',page:0,x:311,y:139,w:15,h:9},{key:'sexo',value:'F',label:'Fem.',page:0,x:350,y:139,w:15,h:9},
 {key:'formaInicio',value:'Súbito',label:'Súbito',page:1,x:366,y:77,w:15,h:9},{key:'formaInicio',value:'Insidioso',label:'Insidioso',page:1,x:366,y:91,w:15,h:9},
 {key:'evolucao',value:'Rápida',label:'Rápida',page:1,x:435,y:77,w:15,h:9},{key:'evolucao',value:'Lenta',label:'Lenta',page:1,x:435,y:91,w:15,h:9},
 {key:'contagioDomiciliar',value:'sim',label:'Domiciliar',page:1,x:493,y:77,w:15,h:9},{key:'contagioExterno',value:'sim',label:'Ext. Domiciliar',page:1,x:493,y:91,w:15,h:9},
]
for(const m of MARCAS_REFERENCIA_BELEM){caixa(m.page,m.x,m.y,m.w,m.h);texto(m.page,m.label,m.x+(m.page===0?0:16),m.y+(m.page===0?15:7),m.page===0?30:60,7)}
export const LINHAS_REFERENCIA_BELEM=[{page:0,x:194,y:748,w:211},{page:1,x:205,y:259,w:215},{page:1,x:96,y:665,w:185},{page:1,x:311,y:665,w:215},{page:1,x:55,y:154,w:198},{page:1,x:398,y:154,w:172}]
export const GRUPOS_REFERENCIA_BELEM=['Identificação','Referência','Responsável','Contrarreferência','Dados clínicos','Internação','Assinatura']
export const formatarDataReferencia=(s:string)=>s.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
