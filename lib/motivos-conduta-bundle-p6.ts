import type {LeitoState} from './uti'
import {campoMotivoBundle,MOTIVOS_MOBILIZACAO} from './condutas-bundle-p6'
import {criteriosAdiarDieta} from './revisao-dieta'
import {alvosNutricionais,avaliarOfertas,lerOfertas} from './avaliacao-nutricional'
import {totalOutrasCalorias} from './outras-calorias'
import {avaliarRiscoLamg,CAPRINI,PADUA,revisarLamg,revisarTev} from './revisao-profilaxias'
export const OPCOES_MOTIVO_BUNDLE:Record<string,string[]>={
 '6':['Boa tolerância à dieta atual','Oferta abaixo da meta nutricional','Retorno após resolução do impedimento à alimentação','Intolerância / vômitos','Jejum para procedimento com retorno programado'],
 'bundle-hidratacao':['Perfusão adequada e oferta hídrica compatível com a meta','Perdas adicionais quantificadas','Sinais de congestão / sobrecarga hídrica','Restrição hídrica prescrita','Hipoperfusão com responsividade documentada','Necessidade de esclarecer responsividade a fluidos','Pós-operatório com retenção / redistribuição','Piora renal com evidências de déficit de volume / oferta insuficiente','Reavaliação da oferta e meta por piora renal'],
 'bundle-dor':['Conforto e adaptação à ventilação mecânica','Agitação com risco ao paciente','Procedimento em curso','Meta de sedação atingida','Preparação para despertar / desmame ventilatório','Ausência de indicação atual de sedação'],
 'bundle-delirium':['Prevenção de delirium','CAM-ICU positivo para delirium','Agitação com risco ao paciente','Preservação do ciclo sono-vigília'],
 'bundle-mobilizacao':['Estabilidade clínica e segurança para mobilização','Progressão funcional conforme tolerância','Instabilidade hemodinâmica','Instabilidade respiratória','Restrição de procedimento / pós-operatório'],
 'bundle-glicemia':['Glicemias dentro da meta individual definida','Hiperglicemia persistente','Hipoglicemia / risco de hipoglicemia','Alteração da dieta / aporte glicêmico','Alteração da corticoterapia / função renal'],
 'bundle-cabeceira':['Prevenção de aspiração / PAV','Controle de pressão intracraniana','Perfusão cerebral individualizada','Conforto / mobilização','Contraindicação temporária ao posicionamento habitual'],
}
export function motivosCondutaBundleP6(s:LeitoState,id:string,d:Record<string,string>,acao:string,chave=''){
 const motivos:string[]=[];const add=(v?:string)=>{if(v?.trim())motivos.push(...v.split(';').map(x=>x.trim()).filter(Boolean))}
 add(d[campoMotivoBundle(id)])
 if(id==='6'){
  if(/zero|Suspendo|Reduzo|Mantenho/.test(acao))for(const [key,label] of criteriosAdiarDieta)if(d[key]==='sim')add(label)
  if(/Progrido|Retomo|retorno/.test(acao)&&d.nutriOfertasV2&&(!d.nutriViaReferencia||d.nutriViaReferencia===s.dietaVia)){
   const a=alvosNutricionais(s,d),r=avaliarOfertas(lerOfertas(s,d),a.vet,a.proteina,/parenteral.*perif/i.test(s.dietaVia),totalOutrasCalorias(d));if(r.alcanca===false)add('VET abaixo da meta calculada')
  }
  if(d.dietaTolerancia)add('Tolerância: '+d.dietaTolerancia)
 }
 if(id==='bundle-hidratacao'){
  if(/Reduzo|Restrinjo|diurético/.test(acao)&&d.fluidosCongestao==='Sinais de congestão')add('Sinais de congestão')
  if(/Aumento|reposição/.test(acao)&&d.fluidosPerfusao==='Comprometida'&&d.fluidosResponsividade==='Responsivo'&&d.fluidosCongestao==='Sem sinais identificados')add('Hipoperfusão com responsividade a fluidos e sem congestão identificada')
  if(/Mantenho/.test(acao)&&d.fluidosPerfusao==='Adequada'&&d.fluidosCongestao==='Sem sinais identificados')add('Perfusão adequada e sem sinais de congestão')
  if(/restrição|Restrinjo/.test(acao)&&s.restricaoHidrica&&s.limiteHidrico24h)add('Restrição hídrica de '+s.limiteHidrico24h+' mL/24h')
 }
 if(id==='bundle-dor'&&/Mantenho|Ajusto/.test(acao))add(s.p6Integracoes?.indicacaoProfunda)
 if(id==='bundle-delirium'&&chave){const cam=(s.camIcu||[]).filter(c=>c.data===chave.slice(0,10)&&c.turno===chave.slice(11)).at(-1);if(cam?.resultado==='Positivo')add('CAM-ICU positivo para delirium')}
 if(id==='bundle-mobilizacao'&&/restrita|Adio|Reduzo|Mantenho/.test(acao))for(const [key,label] of MOTIVOS_MOBILIZACAO)if(d[key]==='sim')add(label)
 if(id==='bundle-glicemia'&&chave)add(s.glicemiaRevisaoP6?.avaliacoes?.[chave]?.justificativa)
 if(id==='bundle-cabeceira'){if(d.cabeceiraMotivo!=='Outra indicação')add(d.cabeceiraMotivo);else add(d.cabeceiraJustificativa)}
 return [...new Set(motivos)]
}
export const motivoCondutaPreenchidoP6=(s:LeitoState,id:string,d:Record<string,string>,acao:string,chave='')=>motivosCondutaBundleP6(s,id,d,acao,chave).length>0
export function motivosProfilaxiaBundleP6(tipo:'tev'|'lamg',d:Record<string,string>){
 const xs:string[]=[];if(d[tipo+'Motivo']?.trim())xs.push(d[tipo+'Motivo'].trim())
 const manter=['Mantenho','Inicio'].includes(d[tipo+'Conduta'])
 if(tipo==='tev'){
  if(manter){if(d.tevContexto==='uti')xs.push('Paciente crítico / UTI');const lista=d.tevModelo==='caprini'?CAPRINI:PADUA;for(const id of (d[d.tevModelo==='caprini'?'tevCaprini':'tevPadua']||'').split('|')){const c=lista.find(c=>c.id===id);if(c)xs.push(c.label)}}
  else {if(d.tevSangramento==='Sim')xs.push('Sangramento ativo / risco hemorrágico');if(d.tevTerapeutica==='Sim')xs.push('Anticoagulação terapêutica em curso');if(d.tevContraHeparina==='Sim')xs.push('Contraindicação a heparinas / HIT');if(d.tevRevisado==='sim'&&revisarTev(d).titulo.startsWith('Pádua <4'))xs.push('Baixo risco pelo escore, em paciente clínico fora da UTI')}
 }else if(manter)xs.push(...avaliarRiscoLamg(d).riscos)
 else if(d.lamgRevisada==='sim'&&revisarLamg(d).titulo.startsWith('Sem indicação'))xs.push('Ausência de fatores de risco após revisão completa e sem outra indicação')
 return [...new Set(xs)]
}

