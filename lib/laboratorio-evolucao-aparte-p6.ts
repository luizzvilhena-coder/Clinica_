import type {LeitoState} from './uti'
import {LAB_FIELDS,compararColetasLabP6,separarLaboratoriosPorData,semReferenciasLaboratorio,type LabField,type LabSnapshot,type LabValues} from './lab-history'
import {coletasUltimoDiaP6,lerBlocoLabGasoP6,linhasHistoricoLabP6} from './laboratorio-gasometria-p6'
import {normalizarCalcioLaboratorioP6} from './calcio-laboratorio-p6'

// A prévia usa as faixas de triagem do P6. Não altera o laudo, a lista de
// problemas nem os registros anteriores. Ausência de faixa não indica normalidade.
type Regra = readonly [campo:LabField, sigla:string, unidade:string|null, minimo?:number, maximo?:number, baixo?:string, alto?:string]
function regras(sexo:LeitoState['sexo']):Regra[]{
  return [
    ['hb','Hb','g/dL',sexo==='Masculino'?13:12,sexo==='Feminino'?16:17,'ANEMIA','HEMOGLOBINA ELEVADA'],
    ['ht','Ht','%',sexo==='Masculino'?40:36,sexo==='Feminino'?46:52,'HEMATÓCRITO REDUZIDO','HEMATÓCRITO ELEVADO'],
    ['leuco','Leucócitos','/mm³',4000,11000,'LEUCOPENIA','LEUCOCITOSE'],
    ['plaquetas','Plaquetas','/mm³',150000,450000,'TROMBOCITOPENIA','TROMBOCITOSE'],
    ['sodio','Na','mEq/L',135,145,'HIPONATREMIA','HIPERNATREMIA'],
    ['potassio','K','mEq/L',3.5,5.1,'HIPOCALEMIA','HIPERCALEMIA'],
    ['magnesio','Mg','mg/dL',1.7,2.4,'HIPOMAGNESEMIA','HIPERMAGNESEMIA'],
    ['fosforo','P','mg/dL',2.5,4.5,'HIPOFOSFATEMIA','HIPERFOSFATEMIA'],
    ['cloro','Cl','mEq/L',98,107,'HIPOCLOREMIA','HIPERCLOREMIA'],
    ['calcio','Ca total','mg/dL',8.5,10.5,'HIPOCALCEMIA','HIPERCALCEMIA'],
    ['creat','Cr','mg/dL',undefined,1.3,undefined,'CREATININA ELEVADA'],
    ['ureia','Ureia','mg/dL',undefined,50,undefined,'UREIA ELEVADA'],
    ['glicose','Glicose','mg/dL',70,140,'HIPOGLICEMIA','HIPERGLICEMIA'],
    ['albumina','Albumina','g/dL',3.5,undefined,'HIPOALBUMINEMIA'],
    ['bilirrubinaTotal','BT','mg/dL',undefined,1.2,undefined,'HIPERBILIRRUBINEMIA'],
    ['bilirrubinaDireta','BD','mg/dL',undefined,0.3,undefined,'BILIRRUBINA DIRETA ELEVADA'],
    ['tgo','TGO','U/L',undefined,40,undefined,'TGO ELEVADA'],
    ['tgp','TGP','U/L',undefined,41,undefined,'TGP ELEVADA'],
    ['fosfataseAlcalina','FA','U/L',40,130,'FOSFATASE ALCALINA REDUZIDA','FOSFATASE ALCALINA ELEVADA'],
    ['gamaGt','GGT','U/L',undefined,61,undefined,'GGT ELEVADA'],
    ['inr','INR','',0.8,1.2,'INR REDUZIDO','INR ELEVADO'],
    ['ttpa','TTPA','s',25,40,'TTPA ENCURTADO','TTPA PROLONGADO'],
    ['bicarbonato','HCO₃','mmol/L',22,26,'BICARBONATO REDUZIDO','BICARBONATO ELEVADO'],
    // A unidade pode variar com o método. Não inferir a escala pelo número.
    ['tp','TP',null,10,14,'TP ENCURTADO','TP PROLONGADO'],['calcioIonico','Ca iônico',null],['lactato','Lactato',null],
    ['pcr','PCR',null],['troponina','Troponina',null],['procalcitonina','Procalcitonina',null],
    ['dDimero','D-dímero',null],['fibrinogenio','Fibrinogênio',null],['ferritina','Ferritina',null],
    ['hba1c','HbA1c','%'],['tsh','TSH',null],['t4Livre','T4 livre',null],['acidoUrico','Ácido úrico',null],
    ['ck','CK',null],['ckmb','CK-MB',null],['dhl','DHL',null],['lipase','Lipase',null],['amilase','Amilase',null]
  ]
}

function coletas(s:LeitoState,ano:number):LabSnapshot[]{
  const historico=s.labHistory||[]
  if(historico.length){
    const dia=coletasUltimoDiaP6(historico)
    return dia.length?dia:linhasHistoricoLabP6(historico).map(l=>l.item)
  }
  if(s.outrosLaboratorios?.trim()){
    const blocos=separarLaboratoriosPorData(s.outrosLaboratorios,ano,true,true)
      .map(b=>({...b,values:lerBlocoLabGasoP6(b.text,ano).values}))
    const dia=coletasUltimoDiaP6(blocos)
    return dia.length?dia:blocos
  }
  const {hb,ht,leuco,plaquetas,creat,ureia,sodio,potassio,magnesio,tp,ttpa,inr,tgo,tgp}=s
  return [{text:'',date:'',values:{hb,ht,leuco,plaquetas,creat,ureia,sodio,potassio,magnesio,tp,ttpa,inr,tgo,tgp}}]
}

const unidades=['g/dL','g/L','mg/dL','mg/L','ng/L','ng/mL','pg/mL','µg/L','µmol/L','mmol/L','mEq/L','U/L','UI/L','%','s','/mm³','/µL','mil/mm³','mil/µL']
const normalizarUnidade=(v:string)=>v.trim().replace(/^[x×]?\s*10(?:\^?3|³)\s*\//i,'mil/').replace(/^[x×]?\s*10(?:\^?9|⁹)\s*\/\s*L$/i,'mil/µL').replace(/\s+/g,'').replace(/μ|u(?=mol|l$)/gi,'µ').replace(/mm3/i,'mm³').replace(/^seg(?:undos?)?$/i,'s')
function unidadeCanonica(v:string){
  const u=normalizarUnidade(v)
  return unidades.find(x=>x.toLowerCase()===u.toLowerCase())||v.trim()
}
const numero=String.raw`\d+(?:[.,]\d+)*`
const unidade=String.raw`[x×]?\s*10(?:\^?[39]|[³⁹])\s*\/\s*(?:mm[³3]|[uµμ]?L)|(?:mil\s*)?\/\s*(?:mm[³3]|[uµμ]L)|(?:[munpfµμ]?(?:g|mol|Eq|i?U))\s*\/\s*(?:dL|mL|L)|%|s(?:eg(?:undos?)?)?\b|mil\b`
// Os campos estruturados têm prioridade. Recupera só a unidade da mesma
// dosagem quando o texto original a contém, sem reimportar valores editados.
const pistas=new Map(LAB_FIELDS.map(([campo,,alias])=>[
  campo,new RegExp('(?:'+alias.source+')\\s*[:=.]*\\s*([<>≤≥]?)\\s*('+numero+')(?![\\d.,]\\d)\\s*\\(?('+unidade+')?', 'gi')
]))
function dadosDaMedida(campo:LabField,valor:string,fonte:string){
  const partes=/^([<>≤≥]?)\s*(\d+(?:[.,]\d+)*)\s*(.*)$/.exec(valor.trim())
  if(!partes)return
  const [,limite,bruto,sufixo]=partes
  if(sufixo&&!/^[a-zA-Zµμ%/³3()\s]+$/.test(normalizarUnidade(sufixo)))return
  const pista=pistas.get(campo)
  const trecho=pista&&fonte?Array.from(fonte.matchAll(pista)).find(m=>m[2].replace(',','.')===bruto.replace(',','.')):undefined
  const unidade=unidadeCanonica(sufixo.replace(/^\((.*)\)$/,'$1')||trecho?.[3]||'')
  const contagem=campo==='leuco'||campo==='plaquetas'
  const decimal=contagem&&!/^mil/i.test(unidade)&&/^\d{1,3}(?:\.\d{3})+$/.test(bruto)?bruto.replace(/\./g,''):bruto.replace(',','.')
  const n=Number(decimal)
  if(!Number.isFinite(n))return
  return {n,limite:limite||trecho?.[1]||'',unidade,contagem,valor:contagem&&Number.isInteger(n)?n.toLocaleString('pt-BR'):decimal.replace('.',',')}
}

type Medida={campo:LabField, texto:string, achado?:string, descritiva:boolean}
function medida(regra:Regra,valores:LabValues,fonte:string,adulto:boolean):Medida|undefined{
  const [campo,sigla,padrao,min,max,baixo,alto]=regra
  const v=dadosDaMedida(campo,String(valores[campo]??''),fonte)
  if(!v)return
  // Uma contagem abreviada sem escala não pode ser multiplicada por mil por suposição.
  const escalaIncerta=!v.unidade&&((campo==='leuco'&&v.n<100)||(campo==='plaquetas'&&v.n<1000)||
    (campo==='hb'&&v.n>30)||(campo==='calcio'&&v.n<3))
  const u=v.unidade||(escalaIncerta?null:padrao)
  const sufixo=u===null?' (unidade não informada)':u?(u.startsWith('/')||u==='%'?'':' ')+u:''
  const texto=sigla+' '+v.limite+v.valor+sufixo
  let n=v.n
  let compativel=u!==null&&u===padrao
  if(campo==='tp'&&u==='s')compativel=true
  if(campo==='hb'&&u==='g/L'){n/=10;compativel=true}
  if(v.contagem&&u==='/µL')compativel=true
  if(v.contagem&&u&&/^mil(?:\/mm³|\/µL)?$/i.test(u)){n*=1000;compativel=true}
  if(u==='mmol/L'&&['sodio','potassio','cloro'].includes(campo))compativel=true
  if(u==='mEq/L'&&campo==='bicarbonato')compativel=true
  const descritiva=!adulto||!compativel||!!v.limite||(min===undefined&&max===undefined)
  const achado=descritiva?undefined:min!==undefined&&n<min?baixo:max!==undefined&&n>max?alto:undefined
  return {campo,texto,achado,descritiva}
}

function lista(itens:string[]){
  return itens.length>1?itens.slice(0,-1).join(', ')+' E '+itens.at(-1):itens[0]||''
}

export function laboratorioEvolucaoAParteP6(s:LeitoState,dataPlantao:string,setor:string){
  const ano=Number(dataPlantao.slice(0,4))||new Date().getFullYear()
  const idade=String(s.idade??'').trim().replace(/\s*anos?$/i,'')
  const adulto=!/pedi[aá]tr|neonat/i.test(setor)&&s.idadeUnidadePediatria!=='meses'&&
    (idade?Number(idade)>=18:/^(UTI\b|Sala Vermelha$|Sala Amarela$|Enfermaria$)/i.test(setor))
  const campos=regras(s.sexo)
  const registros=coletas(s,ano).sort(compararColetasLabP6).map(c=>{
    const original=c.partesColeta?.map(p=>p.text).join('\n')||c.text||''
    const fonte=semReferenciasLaboratorio(normalizarCalcioLaboratorioP6(original))
    const valores=Object.keys(c.values||{}).length?c.values:lerBlocoLabGasoP6(original,ano).values
    const medidas=campos.map(r=>medida(r,valores,fonte,adulto)).filter((m):m is Medida=>!!m)
    return {data:c.date,hora:c.horaColeta,medidas}
  }).filter(r=>r.medidas.length)

  // Se um controle normalizar, levar também seu valor à narrativa e manter o
  // horário de cada resultado. Nunca usar o valor de outra data para completar.
  const alterados=new Set(registros.flatMap(r=>r.medidas.filter(m=>m.achado).map(m=>m.campo)))
  const frases=registros.map(({data,hora,medidas},i)=>{
    const anemia=medidas.some(m=>m.achado==='ANEMIA')
    const pertinente=medidas.some(m=>alterados.has(m.campo))
    const exibir=medidas.filter(m=>!(anemia&&m.achado==='HEMATÓCRITO REDUZIDO')&&
      (!pertinente||alterados.has(m.campo)||m.descritiva))
    const itens=exibir.map(m=>m.achado?m.achado+' ('+m.texto+')':m.texto)
    const dia=data?data.split('-').reverse().join('/'):''
    const quando=[dia,hora?'ÀS '+hora:''].filter(Boolean).join(' ')
    if(registros.length===1)return lista(itens)+(quando?(dia?' NA COLETA DE ':' ')+quando:'')
    const rotulo=hora?'ÀS '+hora:'NO REGISTRO '+(i+1)+' SEM HORÁRIO'
    return rotulo+', '+lista(itens)
  })
  if(!frases.length)return ''
  const data=registros[0].data
  const dia=frases.length>1&&data?' DE '+data.split('-').reverse().join('/'):''
  return 'AO LABORATÓRIO'+dia+', '+frases.join('. ')
}
