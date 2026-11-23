import type {LeitoState} from './uti'

export type CategoriaPerfilP6='instavel'|'observacao'|'estavel'
export type PerfilPacienteP6={categoria:CategoriaPerfilP6;ordem:number}
export type ResumoPerfilP6=PerfilPacienteP6&{leito:number;ordemGrupo:number;ordemGeral:number;rotulo:string}
export const PERFIS_P6=[
 {id:'instavel' as const,rotulo:'Instável',descricao:'Paciente instável · prioridade máxima',cor:'#b91c1c',fundo:'#fee2e2'},
 {id:'observacao' as const,rotulo:'Observação',descricao:'Paciente em observação · prioridade intermediária',cor:'#a16207',fundo:'#fef3c7'},
 {id:'estavel' as const,rotulo:'Estável',descricao:'Paciente estável · prioridade menor',cor:'#15803d',fundo:'#dcfce7'},
]
export function categoriaValidaP6(valor:unknown):valor is CategoriaPerfilP6{
 return valor==='instavel'||valor==='observacao'||valor==='estavel'
}
const ordemValida=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=10?Number(v):11
const leitosOcupados=(estados:Record<number,LeitoState>)=>
 Object.entries(estados).map(([n,dados])=>({leito:Number(n),dados}))
 .filter(x=>Number.isInteger(x.leito)&&x.leito>0&&x.leito<=10&&!!x.dados?.nomeCompleto?.trim())

export function listarPerfisP6(estados:Record<number,LeitoState>):ResumoPerfilP6[]{
 let geral=0
 return PERFIS_P6.flatMap(({id,rotulo})=>
  leitosOcupados(estados).filter(x=>x.dados.perfilPacienteP6?.categoria===id)
   .sort((a,b)=>ordemValida(a.dados.perfilPacienteP6?.ordem)-ordemValida(b.dados.perfilPacienteP6?.ordem)||a.leito-b.leito)
   .map((x,i)=>({leito:x.leito,categoria:id,ordem:i+1,ordemGrupo:i+1,ordemGeral:++geral,rotulo}))
 )
}
export function mapaPerfisP6(estados:Record<number,LeitoState>):Record<number,ResumoPerfilP6>{
 return Object.fromEntries(listarPerfisP6(estados).map(x=>[x.leito,x]))
}

/** Reorders one patient without changing the physical beds. Existing members
 * of either affected category are renumbered with unique positions. */
export function reordenarPerfisP6(estados:Record<number,LeitoState>,leito:number,categoria:CategoriaPerfilP6|null,posicao:number){
 const paciente=estados[leito]
 if(!paciente?.nomeCompleto?.trim())return [] as Array<{leito:number;perfil:PerfilPacienteP6|null}>
 const classificados=listarPerfisP6(estados).filter(x=>x.leito!==leito)
 const anterior=paciente.perfilPacienteP6?.categoria
 const grupos=Object.fromEntries(PERFIS_P6.map(c=>[c.id,classificados.filter(x=>x.categoria===c.id).map(x=>x.leito)])) as Record<CategoriaPerfilP6,number[]>
 if(categoriaValida(categoria)){
  const destino=grupos[categoria]
  destino.splice(Math.max(0,Math.min(destino.length,Math.floor(Number(posicao)||1)-1)),0,leito)
 }
 const atualizacoes:Array<{leito:number;perfil:PerfilPacienteP6|null}>=[]
 for(const {id} of PERFIS_P6)for(const [indice,n] of grupos[id].entries()){
  const desejado={categoria:id,ordem:indice+1}
  const antigo=estados[n]?.perfilPacienteP6
  if(antigo?.categoria!==desejado.categoria||antigo?.ordem!==desejado.ordem)
   atualizacoes.push({leito:n,perfil:desejado})
 }
 if(!categoria&&anterior)atualizacoes.push({leito,perfil:null})
 return atualizacoes
}

export function rotuloPassagemPerfilP6(resumo?:ResumoPerfilP6){
 return resumo?resumo.rotulo+' '+resumo.ordemGrupo:''
}
