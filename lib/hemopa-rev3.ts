// Coordenadas em pontos, medidas no FORM AT 10 anexado (origem no canto superior esquerdo).
export const HEMOPA_W=595.303955078125,HEMOPA_H=841.8897705078125
export const HEMOPA_MODELO='/modelos/hemopa-rev3-at10.pdf'
export const HEMOPA_IMAGENS=['/modelos/hemopa-rev3-at10-1.webp','/modelos/hemopa-rev3-at10-2.webp']
export type CampoHemopa={key:string;label:string;page:number;x:number;y:number;w:number;h:number;grupo:string;multi?:boolean;partes?:Array<{x:number;w:number}>}
const campo=(key:string,label:string,page:number,x:number,y:number,w:number,h:number,grupo:string,multi=false):CampoHemopa=>({key,label,page,x,y,w,h,grupo,multi})
const data=(key:string,label:string,page:number,y:number,h:number,limites:number[],grupo:string):CampoHemopa=>({...campo(key,label,page,limites[0]+1,y,limites[5]-limites[0]-2,h,grupo),partes:[0,2,4].map(i=>({x:limites[i]+1,w:limites[i+1]-limites[i]-2}))})
export const HEMOPA_CAMPOS:CampoHemopa[]=[
 campo('nome','Nome completo',0,135.1,102.8,428.6,16.5,'Identificação',true),
 campo('mae','Nome da mãe',0,91.1,123.1,473.6,16.5,'Identificação',true),
 data('nascimento','Nascimento (DD/MM/AAAA)',0,150.3,9.5,[114.52,144.58,147.07,177.13,179.63,209.65],'Identificação'),
 campo('sexo','Sexo',0,238.7,150.3,38,9.5,'Identificação'),campo('peso','Peso',0,304.3,150.3,38,9.5,'Identificação'),
 campo('raca','Raça',0,375.3,150.3,48,9.5,'Identificação'),campo('religiao','Religião',0,465.4,150.3,98,9.5,'Identificação'),
 campo('hospital','Hospital',0,67,164.5,498.6,15.5,'Identificação',true),
 campo('prontuario','Registro hospitalar',0,91.1,192.9,113,9.5,'Identificação'),
 campo('setor','Enfermaria / setor',0,257.8,192.9,118,9.5,'Identificação'),
 campo('leito','Leito',0,405,192.9,158,9.5,'Identificação'),
 campo('cns','CNS / SUS',0,74.1,215.2,163,9.5,'Identificação'),
 campo('transfusaoPeriodo','Período',0,242.1,237.4,68,9.5,'Antecedentes de transfusão'),
 campo('transfusaoLocal','Local',0,341.2,237.4,223,9.5,'Antecedentes de transfusão'),
 campo('ht','Hematócrito',0,92.6,259.7,37.9,9.5,'Histórico e exames'),
 campo('hb','Hemoglobina',0,205.7,259.7,32.8,9.5,'Histórico e exames'),
 campo('plaquetas','Plaquetas',0,341.3,259.7,52.8,9.5,'Histórico e exames'),
 campo('tp','TP',0,410.4,259.7,22.8,9.5,'Histórico e exames'),
 campo('ttpa','TTPA',0,460.9,259.7,103,9.5,'Histórico e exames'),
 campo('diagnostico','Diagnóstico',0,130.2,274.8,433.4,16.5,'Histórico e exames',true),
 campo('justificativa','Justificativa transfusional detalhada',0,185.2,299.5,378.3,14,'Histórico e exames',true),
 campo('hemacias','Concentrado de hemácias — unidade / mL',0,290,359.4,259,19,'Hemocomponentes',true),
 campo('plaquetasPedido','Concentrado de plaquetas — unidade / mL',0,290,382.7,259,19,'Hemocomponentes',true),
 campo('plasma','Plasma fresco congelado — unidade / mL',0,290,405.9,259,11.5,'Hemocomponentes'),
 campo('outroNome','Outros — componente',0,68,421,216,17,'Hemocomponentes',true),
 campo('outroVolume','Outros — unidade / mL',0,290,421,259,17,'Hemocomponentes',true),
 data('dataProgramada','Data programada',0,574.4,9.5,[311.23,336.28,338.78,363.8,366.29,391.34],'Tipo de transfusão'),
 campo('horaProgramada','Hora programada',0,416.9,574.4,32.9,9.5,'Tipo de transfusão'),
 campo('medico','Médico(a) solicitante / CRM',0,140,597.1,278.2,9.5,'Tipo e médico'),
 data('dataPedido','Data do pedido',0,597.1,9.5,[446.84,471.86,474.36,499.41,501.91,526.93],'Tipo e médico'),
 campo('medicoTermo','Médico(a) responsável pelo termo',0,126.7,700,283.2,7.5,'Termo de extrema urgência'),
 data('dataTermo','Data do termo',0,698.6,9,[438.55,458.56,461.06,481.11,483.6,508.62],'Termo de extrema urgência'),
 campo('medicoIncompativel','Médico(a) responsável pela transfusão incompatível',0,134.5,774,309,7.5,'Termo de transfusão incompatível'),
 data('dataIncompativel','Data do termo de transfusão incompatível',0,772.7,9,[477.95,500.2,502.98,530.78,533.56,561.36],'Termo de transfusão incompatível'),
 campo('assinaturaConsentimento','Paciente / responsável — preenchimento manual',1,31.8,290.2,373.3,8.2,'Consentimento'),
 data('dataConsentimento','Data do consentimento',1,288.9,9.5,[432.77,467.79,472.82,507.84,510.34,550.41],'Consentimento'),
 ...[
 ['tecnico','Coletado por',98.88,364.31,350.65,388.3,463.43,487.92,558.01,'dataColeta','horaColeta'],
 ['revisor','Revisado por',100.39,365.81,379.4,389.8,464.93,489.42,559.51,'dataRevisao','horaRevisao'],
 ['recebedor','Recebido por',100.89,366.32,405.85,390.3,465.44,489.92,560.02,'dataRecebimento','horaRecebimento']
 ].flatMap(([key,label,x,fim,y,dx,df,hx,hf,dk,hk])=>[
 campo(String(key),String(label),1,Number(x)+1,Number(y)-10.6,Number(fim)-Number(x)-2,9.5,'Coleta da amostra'),
 campo(String(dk),'Data — '+label,1,Number(dx)+1,Number(y)-10.6,Number(df)-Number(dx)-2,9.5,'Coleta da amostra'),
 campo(String(hk),'Hora — '+label,1,Number(hx)+1,Number(y)-10.6,Number(hf)-Number(hx)-2,9.5,'Coleta da amostra')]),
 ...[0,1].flatMap(linha=>['ABO/Rh','PAI I','PAI II','AC','CD','Data','Hora','Assinatura'].map((label,i)=>{
  const xs=[29.4,87.5,151.9,237.2,279.5,343.8,408.2,472.4,570.6]
  return campo('hemopaTriagem'+linha+'_'+i,label+' — triagem '+(linha+1),1,xs[i]+1,linha?484.4:470,xs[i+1]-xs[i]-2,12.5,'Uso exclusivo da Fundação HEMOPA')
 })),
 ...Array.from({length:5},(_,linha)=>['Produto','Tipagem','Nº da bolsa','Nº da amostra','Volume','Validade','Resultado','Data','Assinatura'].map((label,i)=>{
  const xs=[29.4,80.8,136.2,200.8,275.1,321.9,383.5,442.8,499.9,571.9]
  return campo('hemopaProduto'+linha+'_'+i,label+' — produto '+(linha+1),1,xs[i]+1,534.3+linha*14.6,xs[i+1]-xs[i]-2,12.5,'Uso exclusivo da Fundação HEMOPA')
 })).flat(),
 campo('observacoesHemopa','Observações — uso exclusivo HEMOPA',1,30.5,619,539.5,9,'Uso exclusivo da Fundação HEMOPA')
]
export type MarcaHemopa={key:string;label:string;page:number;x:number;y:number;grupo:string;exclusivo?:string}
const marca=(key:string,label:string,page:number,x:number,y:number,grupo:string,exclusivo?:string):MarcaHemopa=>({key,label,page,x,y,grupo,exclusivo})
export const HEMOPA_MARCAS:MarcaHemopa[]=[
 marca('transfusaoNao','Não',0,148.2,240.2,'Antecedentes de transfusão','antecedentes'),marca('transfusaoSim','Sim',0,179.7,240.2,'Antecedentes de transfusão','antecedentes'),
 marca('tacoSim','Sim',0,304.8,318.5,'Risco TACO','taco'),marca('tacoNao','Não',0,334.8,318.5,'Risco TACO','taco'),
 marca('ic','Insuficiência cardíaca',0,100.9,330,'Fatores de risco TACO'),marca('ir','Insuficiência renal',0,218.2,330,'Fatores de risco TACO'),
 marca('hb5','Hb < 5,0',0,388.4,330,'Fatores de risco TACO'),marca('hipoalbuminemia','Hipoalbuminemia / gestação',0,532.2,330,'Fatores de risco TACO'),
 marca('abaixo3','Abaixo de 3 anos',0,166.4,338.8,'Fatores de risco TACO'),marca('acima60','Acima de 60 anos',0,364.8,338.8,'Fatores de risco TACO'),
 ...[['leuco','Leucorredução por filtração',454],['irradiacao','Irradiação',466],['aliquotagem','Aliquotagem',477.4],['fenotipagem','Fenotipagem',488.8],['lavagem','Lavagem',500.2],['aferese','Aférese / plaquetas',521.7]].map(([key,label,y])=>marca(String(key),String(label),0,43.4,Number(y),'Procedimentos especiais e coleta')),
 ...[['naoUrgente','Não urgente',544.2],['urgente','Urgente',555.4],['extrema','Extrema urgência',566.6],['programada','Programada eletiva',577.8]].map(([key,label,y])=>marca(String(key),String(label),0,31.5,Number(y),'Tipo de transfusão','tipo')),
 marca('consente','Fui esclarecido(a) e concordo',1,68,281,'Consentimento','consentimento'),marca('naoConsente','Fui esclarecido(a) e não concordo',1,212,281,'Consentimento','consentimento')
]
export function alterarMarcaHemopa(d:Record<string,string>,key:string,on:boolean){
 const m=HEMOPA_MARCAS.find(x=>x.key===key),next={...d}
 if(!m)return next
 if(on&&m.exclusivo)for(const a of HEMOPA_MARCAS)if(a.exclusivo===m.exclusivo)next[a.key]=''
 next[key]=on?'sim':''
 return next
}
export const dataCampoHemopa=(key:string)=>key==='nascimento'||/^hemopa(?:Triagem[01]_5|Produto[0-4]_[57])$/.test(key)||['dataProgramada','dataPedido','dataTermo','dataIncompativel','dataConsentimento','dataColeta','dataRevisao','dataRecebimento'].includes(key)
export const formatarDataHemopa=(valor:string)=>valor.replace(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/,'$3/$2/$1')
export function subcamposHemopaP6(f:CampoHemopa,valor:string){
 if(!f.partes)return [{...f,valor}]
 const partes=formatarDataHemopa(valor).split('/')
 return f.partes.map((parte,i)=>({...f,...parte,key:f.key+'__'+i,label:f.label+' — '+['dia','mês','ano'][i],valor:partes[i]||'',partes:undefined}))
}
