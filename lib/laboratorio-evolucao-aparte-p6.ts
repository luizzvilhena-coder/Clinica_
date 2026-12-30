import type {LeitoState} from './uti'
import {LAB_FIELDS,compararColetasLabP6,separarLaboratoriosPorData,semReferenciasLaboratorio,type LabField,type LabSnapshot} from './lab-history'
import {coletasUltimoDiaP6,lerBlocoLabGasoP6,linhasHistoricoLabP6} from './laboratorio-gasometria-p6'
import {normalizarCalcioLaboratorioP6} from './calcio-laboratorio-p6'

// A prévia usa as faixas de triagem do P6. Não altera o laudo, a lista de
// problemas nem os registros anteriores. Ausência de faixa não indica normalidade.
type Regra = readonly [campo:LabField, sigla:string, unidade:string, minimo?:number, maximo?:number, baixo?:string, alto?:string]
function regras(sexo:LeitoState['sexo']):Regra[]{
  return [
    ['hb','HB','g/dL',sexo==='Masculino'?13:12,sexo==='Feminino'?16:17,'ANEMIA','HEMOGLOBINA ELEVADA'],
    ['ht','','%',sexo==='Masculino'?40:36,sexo==='Feminino'?46:52,'HEMATÓCRITO REDUZIDO','HEMATÓCRITO ELEVADO'],
    ['leuco','','/mm³',4000,11000,'LEUCOPENIA','LEUCOCITOSE'],
    ['plaquetas','PLAQUETAS','/mm³',150000,450000,'TROMBOCITOPENIA','TROMBOCITOSE'],
    ['sodio','NA','mEq/L',135,145,'HIPONATREMIA','HIPERNATREMIA'],
    ['potassio','K','mEq/L',3.5,5.1,'HIPOCALEMIA','HIPERCALEMIA'],
    ['magnesio','MG','mg/dL',1.7,2.4,'HIPOMAGNESEMIA','HIPERMAGNESEMIA'],
    ['fosforo','P','mg/dL',2.5,4.5,'HIPOFOSFATEMIA','HIPERFOSFATEMIA'],
    ['cloro','CL','mEq/L',98,107,'HIPOCLOREMIA','HIPERCLOREMIA'],
    ['calcio','CA TOTAL','mg/dL',8.5,10.5,'HIPOCALCEMIA','HIPERCALCEMIA'],
    ['creat','','mg/dL',undefined,1.3,undefined,'CREATININA ELEVADA'],
    ['ureia','','mg/dL',undefined,50,undefined,'UREIA ELEVADA'],
    ['glicose','','mg/dL',70,140,'HIPOGLICEMIA','HIPERGLICEMIA'],
    ['albumina','','g/dL',3.5,undefined,'HIPOALBUMINEMIA'],
    ['bilirrubinaTotal','BT','mg/dL',undefined,1.2,undefined,'HIPERBILIRRUBINEMIA'],
    ['bilirrubinaDireta','','mg/dL',undefined,0.3,undefined,'BILIRRUBINA DIRETA ELEVADA'],
    ['tgo','','U/L',undefined,40,undefined,'TGO ELEVADA'],
    ['tgp','','U/L',undefined,41,undefined,'TGP ELEVADA'],
    ['fosfataseAlcalina','','U/L',40,130,'FOSFATASE ALCALINA REDUZIDA','FOSFATASE ALCALINA ELEVADA'],
    ['gamaGt','','U/L',undefined,61,undefined,'GGT ELEVADA'],
    ['inr','','',0.8,1.2,'INR REDUZIDO','INR ELEVADO'],
    // O P6 separa o tempo (tp, em segundos) da atividade percentual (tpAtividade).
    ['tp','','s',10,14,'TP ENCURTADO','TP PROLONGADO'],
    ['ttpa','','s',25,40,'TTPA ENCURTADO','TTPA PROLONGADO'],
    ['bicarbonato','','mmol/L',22,26,'BICARBONATO REDUZIDO','BICARBONATO ELEVADO'],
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

function alteracao(regra:Regra,valor:string,fonte:string){
  const [campo,sigla,padrao,min,max,baixo,alto]=regra
  const v=dadosDaMedida(campo,valor,fonte)
  if(!v||v.limite)return
  // Uma contagem abreviada sem escala não pode ser multiplicada por mil por suposição.
  const escalaIncerta=!v.unidade&&((campo==='leuco'&&v.n<100)||(campo==='plaquetas'&&v.n<1000)||
    (campo==='hb'&&v.n>30)||(campo==='calcio'&&v.n<3))
  if(escalaIncerta)return
  const u=v.unidade||padrao
  let n=v.n
  let compativel=u===padrao
  if(campo==='hb'&&u==='g/L'){n/=10;compativel=true}
  if(v.contagem&&u==='/µL')compativel=true
  if(v.contagem&&u&&/^mil(?:\/mm³|\/µL)?$/i.test(u)){n*=1000;compativel=true}
  if(u==='mmol/L'&&['sodio','potassio','cloro'].includes(campo))compativel=true
  if(u==='mEq/L'&&campo==='bicarbonato')compativel=true
  if(!compativel)return
  const achado=min!==undefined&&n<min?baixo:max!==undefined&&n>max?alto:undefined
  if(!achado)return
  const sufixo=u?(u.startsWith('/')||u==='%'?'':' ')+u:''
  const prefixo=sigla&&achado!=='HEMOGLOBINA ELEVADA'?sigla+' ':''
  return {achado,texto:achado+' ('+prefixo+v.valor+sufixo+')'}
}

function lista(itens:string[]){
  return itens.length>1?itens.slice(0,-1).join(', ')+' E '+itens.at(-1):itens[0]||''
}

export function laboratorioEvolucaoAParteP6(s:LeitoState,dataPlantao:string,setor:string){
  const ano=Number(dataPlantao.slice(0,4))||new Date().getFullYear()
  const idade=String(s.idade??'').trim().replace(/\s*anos?$/i,'')
  const adulto=!/pedi[aá]tr|neonat/i.test(setor)&&s.idadeUnidadePediatria!=='meses'&&
    (idade?Number(idade)>=18:/^(UTI\b|Sala Vermelha$|Sala Amarela$|Enfermaria$)/i.test(setor))
  if(!adulto)return ''

  // Mesma prioridade do resumo dos leitos. Cada valor mantém a unidade da sua
  // própria coleta, inclusive quando vários painéis foram agrupados no histórico.
  const paineis=coletas(s,ano).flatMap(c=>c.partesColeta?.length?c.partesColeta:[c])
    .sort((a,b)=>compararColetasLabP6(b,a))
  const recentes=new Map<LabField,{valor:string;fonte:string}>()
  const campos=regras(s.sexo)
  for(const painel of paineis){
    if(painel.date!==paineis[0].date)break
    const texto=painel.text||''
    const valores=Object.keys(painel.values||{}).length?painel.values:lerBlocoLabGasoP6(texto,ano).values
    let fonte:string|undefined
    for(const [campo] of campos){
      if(recentes.has(campo))continue
      const valor=String(valores[campo]??'').trim()
      if(!valor)continue
      fonte??=semReferenciasLaboratorio(normalizarCalcioLaboratorioP6(texto))
      recentes.set(campo,{valor,fonte})
    }
  }

  // Selecionar antes de interpretar. Um controle normal ou sem unidade
  // compatível não pode fazer reaparecer uma alteração mais antiga.
  const achados=campos.flatMap(regra=>{
    const ultimo=recentes.get(regra[0])
    const item=ultimo&&alteracao(regra,ultimo.valor,ultimo.fonte)
    return item?[item]:[]
  })
  const anemia=achados.some(item=>item.achado==='ANEMIA')
  const itens=achados.filter(item=>!anemia||item.achado!=='HEMATÓCRITO REDUZIDO').map(item=>item.texto)
  return itens.length?'AO LABORATÓRIO, '+lista(itens):''
}
