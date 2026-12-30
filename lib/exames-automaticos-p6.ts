import {identidadePortal,textoParaAdicionar,type Estudo,type UnidadeImagem} from './portal-imagem'
import {salvarLabGasoP6,labGasoSalvoP6,type BlocoLabGasoP6} from './laboratorio-gasometria-p6'
import type {LeitoState} from './uti'
import {resultadosDisponiveisLaboratorioP6} from './datas-disponiveis-laboratorio-p6'

export type TipoPortalP6='laboratorio'|'imagem'
export type CulturaDgsP6={
 id:string;tipo:string;material:string;amostra:string;data:string;hora:string;solicitacao?:string;resultadoData:string
 estado:'Pendente'|'Resultado disponível'|'Conferir';amostraPendente?:boolean;detalhe?:string;sensibilidade?:string
 verificadaEm:number
}
export type ConsultaCulturasP6={
 consultadoEm:number;parcial:boolean;itens:CulturaDgsP6[]
 continuacao?:{inicio:number;concluidos:string[]}
}
export type ConsultaAutomaticaP6={
 identidade:string;unidade:UnidadeImagem;estado:'fila'|'consultando'|'atualizado'|'parcial'|'sem-exames'|'identificacao'|'pendente'|'erro';
 solicitadoEm:number;terminadoEm?:number;tentarEm?:number;tentativas:number;retomar?:boolean;etapa?:string;aviso?:string;
 laboratorio?:BlocoLabGasoP6[];culturasDgs?:ConsultaCulturasP6;imagens?:Estudo[];concluidos?:string[];
 unidadeConsultada?:UnidadeImagem;unidadesTentadas?:UnidadeImagem[];versaoLeitor?:number;prioridade?:boolean
}
export type DadosExamesP6=LeitoState&{examesAutomaticosP6?:Partial<Record<TipoPortalP6,ConsultaAutomaticaP6>>}
export const INTERVALO_EXAMES_P6=15*60*1000
export function ultimasDuasDatasLaboratorioP6<T extends {date:string}>(blocos:T[],hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'}).format(new Date())){
 const anterior=new Date(hoje+'T12:00:00Z')
 anterior.setUTCDate(anterior.getUTCDate()-1)
 const ontem=anterior.toISOString().slice(0,10)
 return blocos.filter(b=>b.date===hoje||b.date===ontem).sort((a,b)=>b.date.localeCompare(a.date))
}
export function resultadosPorSalvarP6(atual:Pick<DadosExamesP6,'labHistory'|'gasometriasP6'>,consulta:ConsultaAutomaticaP6){
 return resultadosDisponiveisLaboratorioP6(consulta.laboratorio||[]).filter(b=>!b.pendencias?.some(p=>!p.endsWith(' (contagem absoluta)'))&&!labGasoSalvoP6(atual,b))
}
export function importarExamesAutomaticosP6(atual:DadosExamesP6,tipo:TipoPortalP6,consulta:ConsultaAutomaticaP6):DadosExamesP6{
 if(identidadePortal(atual)!==consulta.identidade)return atual
 let resultado=atual
 if(tipo==='laboratorio'){
  const novos=resultadosPorSalvarP6(atual,consulta)
  if(novos.length)resultado=salvarLabGasoP6(atual,novos) as DadosExamesP6
 }else{
  const imagens=[...(atual.examesImagem||[])]
  for(const e of consulta.imagens||[]){
   const laudo=textoParaAdicionar(e)
   if(!laudo||e.estado!=='liberado')continue
   const id='mm-'+e.id
   if(imagens.some(x=>x.id===id||x.data===e.data&&x.tipo===e.tipo&&x.laudo===laudo))continue
   imagens.push({id,tipo:e.tipo,data:e.data,hora:e.hora,laudo})
  }
  resultado={...atual,examesImagem:imagens}
 }
 return {...resultado,examesAutomaticosP6:{...atual.examesAutomaticosP6,[tipo]:consulta}}
}

