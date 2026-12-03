import {narrarItemBundleP6} from './narrativa-bundle-p6'
import type {LeitoState} from './uti'
import {gerarResumoBundle} from './resumo-bundle'
import {criteriosAdiarDieta,CRITERIOS_RETORNO} from './revisao-dieta'
import {dadosFluidosComProntuario,dadosParaCalculoFluidos,calcularRevisaoFluidos,criteriosTrs} from './revisao-fluidos'
import {linhasExecucaoBundle} from './execucao-bundle'
import {plantaoAtual} from './plantao-atual'
import {usaBundleUti} from './bundle-uti'

export const TITULO_BUNDLE_EVOLUCAO='BUNDLE DE UTI'
const presente=(v:unknown)=>String(v??'').trim()
const frase=(v:string)=>v.trim().replace(/[.;\s]+$/,'')+'.'
export function linhasBundleEvolucaoP6(s:LeitoState,data:string,setor:string,chave?:string):string[]{
 if(!usaBundleUti(setor))return []
 const atual=plantaoAtual()
 const k=chave??(data===atual.data?atual.chave:Object.keys(s.bundleUtiP6?.plantoes||{}).filter(k=>k.startsWith(data+':')).sort().at(-1)||data+':Diurno')
 const p=s.bundleUtiP6?.plantoes?.[k],d=p?.dados||{},x=s.p6Integracoes||{}
 const secoes=gerarResumoBundle(s,k)
 const resultado:string[]=[]
 for(const sec of secoes){
  let partes=sec.revisao.filter(v=>v!=='CAM-ICU não avaliável.')
  if(sec.id==='dieta'){
   partes=[]
   const tem=Object.keys(d).some(k=>/^(dieta|retorno|nutri)/.test(k)&&presente(d[k]))
   if(tem){
    partes.push(...sec.atual)
    for(const [key,label] of criteriosAdiarDieta)if(d[key]==='sim')partes.push('Critério para adiar a dieta: '+label)
    for(const [key,label] of CRITERIOS_RETORNO)if(d[key]==='sim'||d[key]==='nao')partes.push(label+': '+(d[key]==='sim'?'confirmado':'não confirmado'))
    if(d.dietaPodeProgredir)partes.push(d.dietaPodeProgredir==='Não'?'Não progressão da dieta nesta revisão':'Progressão da dieta proposta nesta revisão')
    partes.push(...sec.revisao.filter(v=>!v.startsWith('Pode progredir a dieta:')))
   }
  }else if(sec.id==='hidratacao'){
   partes=[]
   if(Object.keys(d).some(k=>/^(fluidos|pi|trs)/.test(k)&&presente(d[k]))){
    const f=dadosFluidosComProntuario(d,s),r=calcularRevisaoFluidos(dadosParaCalculoFluidos(f),d.fluidosPesoCalculo||s.peso)
    if(presente(f.fluidosDiurese))partes.push('Diurese de '+f.fluidosDiurese+' mL'+(f.fluidosHoras?' em '+f.fluidosHoras+' h':''))
    if(r.diureseKgHora!==null)partes.push('Diurese de '+Number(r.diureseKgHora.toFixed(2)).toLocaleString('pt-BR')+' mL/kg/h')
    if(r.balanco!==null)partes.push('Balanço hídrico de '+r.balanco+' mL'+(f.fluidosHoras?' em '+f.fluidosHoras+' h':''))
    else if(presente(f.fluidosBalancoInformado))partes.push('Balanço hídrico informado de '+f.fluidosBalancoInformado+' mL')
    const campos:Record<string,string>={fluidosPerfusao:'Perfusão',fluidosCongestao:'Congestão',fluidosFase:'Fase hemodinâmica',fluidosResponsividade:'Responsividade a fluidos',fluidosRenal:'Função renal',fluidosEletrolitos:'Eletrólitos',fluidosEdemaPulmonar:'Edema pulmonar por sobrecarga',fluidosDiureticoResposta:'Resposta ao diurético',fluidosAvaliacao:'Avaliação',fluidosManutencao:'Finalidade de manutenção confirmada',fluidosCasoComplexo:'Situação clínica complexa',piFebre:'Febre',piTemperatura:'Temperatura (°C)',piHorasFebre:'Duração da febre (h)',piSudorese:'Sudorese',fluidosPerdas:'Perdas adicionais',fluidosInsensiveis:'Perdas insensíveis estimadas (mL)',fluidosMetaBalanco:'Meta de balanço (mL)',trsUrgencia:'Urgência dialítica',fluidosAjusteRealizado:'Ajuste de hidratação realizado',fluidosPlano:'Plano de fluidos',fluidosReavaliar:'Reavaliação'}
    for(const [key,label] of Object.entries(campos))if(presente(d[key]))partes.push(label+': '+d[key].replace(/\|/g,'; '))
    if(d.fluidosAjusteRealizado==='Sim'&&d.fluidosAjusteDescricao)partes.push(d.fluidosAjusteDescricao)
    for(const [key,label] of criteriosTrs)if(d[key]==='Sim')partes.push('Critério de TRS: '+label)
   }
  }else if(sec.id==='bundle-dor'){
   if(s.bps||d.revisaoSedacao||x.revisaoSedacao||d.sedacaoPlano||x.rassMeta||x.indicacaoProfunda)partes=[...sec.atual,...partes]
   if((d.revisaoSedacao||x.revisaoSedacao)==='Manter')partes=partes.map(v=>v.replace(/^Meta RASS:/,'Meta RASS mantida:'))
  }else if(sec.id==='bundle-cabeceira'){
   if(s.cabeceiraGraus)partes=[...sec.atual,...partes]
  }else if(sec.id==='bundle-tre'){
   partes=[...sec.atual.filter(v=>!/Não avaliável/.test(v)),...partes]
  }else if(sec.id==='21'){
   // Cultures are chart context, not a recorded antibiotic review.
   partes=partes.filter(v=>v.includes('revisão cadastrada:')||v===p?.checagens?.['bundle-atb']?.observacao||v.startsWith('Observação registrada:'))
  }
  const id=sec.id==='dieta'?'6':sec.id==='hidratacao'?'bundle-hidratacao':sec.id
  const checagem=Object.entries(p?.checagens||{}).find(([key])=>key===id)?.[1]
  if(checagem?.status&&checagem.status!=='pendente')partes.push('Revisão: '+({'realizado':'realizada','nao-indicado':'não indicada','contraindicado':'contraindicada'}[checagem.status]||checagem.status))
  if(checagem?.observacao)partes.push(checagem.observacao)
  partes.push(...linhasExecucaoBundle(id,d))
  const unicas=[...new Set(partes.map(presente).filter(Boolean).map(v=>narrarItemBundleP6(sec.id,v)))]
  if(unicas.length)resultado.push(sec.titulo+': '+unicas.map(frase).join(' '))
 }
 return resultado
}

/** Replace only the managed section, retaining every other character of the draft. */
export function atualizarBlocoBundleEvolucaoP6(texto:string,linhas:string[]){
 const sem=texto.replace(/^[ \t]*#[ \t]*BUNDLE DE UTI[ \t]*:?[ \t]*\r?\n[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/gim,'')
 if(!linhas.length)return sem
 const bloco='# '+TITULO_BUNDLE_EVOLUCAO+'\n'+linhas.map(l=>'- '+l.toLocaleUpperCase('pt-BR')).join('\n')
 const conduta=/^[ \t]*#[ \t]*CONDUTAS?[ \t]*:?[ \t]*(?:\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(sem)
 const pos=conduta?conduta.index+conduta[0].trimEnd().length:sem.trimEnd().length
 return sem.slice(0,pos)+'\n\n'+bloco+(sem.slice(pos)||'')
}

export function intervaloBundleEvolucaoP6(texto:string){
 const m=/^[ \t]*#[ \t]*BUNDLE DE UTI[ \t]*:?(?:[ \t]*\r?\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(texto)
 return m?{inicio:m.index,fim:m.index+m[0].length}:null
}

