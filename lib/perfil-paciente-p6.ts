import type {LeitoState} from './uti'

export type CategoriaPerfilP6='instavel'|'observacao'|'estavel'
export type PerfilPacienteP6={categoria:CategoriaPerfilP6;ordem?:number}
export type ResumoPerfilP6=PerfilPacienteP6&{leito:number;ordemGrupo?:number;ordemGeral?:number;rotulo:string}
export const PERFIS_P6=[
 {id:'instavel' as const,rotulo:'Instável',descricao:'Paciente instável · prioridade máxima',cor:'#b91c1c',fundo:'#fee2e2'},
 {id:'observacao' as const,rotulo:'Observação',descricao:'Paciente em observação · prioridade intermediária',cor:'#eab308',fundo:'#facc15'},
 {id:'estavel' as const,rotulo:'Estável',descricao:'Paciente estável · prioridade menor',cor:'#15803d',fundo:'#dcfce7'},
]
export function categoriaValidaP6(valor:unknown):valor is CategoriaPerfilP6{
 return valor==='instavel'||valor==='observacao'||valor==='estavel'
}
const ordemValida=(v:unknown):number|null=>typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=10?Number(v):null
const leitosOcupados=(estados:Record<number,LeitoState>)=>
 Object.entries(estados).map(([n,dados])=>({leito:Number(n),dados}))
 .filter(x=>Number.isInteger(x.leito)&&x.leito>0&&x.leito<=10&&!!x.dados?.nomeCompleto?.trim())

export function listarPerfisP6(estados:Record<number,LeitoState>):ResumoPerfilP6[]{
 let geral=0
 const ocupados=leitosOcupados(estados)
 return PERFIS_P6.flatMap(({id,rotulo})=>{
  let grupo=0
  return ocupados.filter(x=>x.dados.perfilPacienteP6?.categoria===id)
   .sort((a,b)=>(ordemValida(a.dados.perfilPacienteP6?.ordem)??99)-(ordemValida(b.dados.perfilPacienteP6?.ordem)??99)||a.leito-b.leito)
   .map(x=>{
    // Classificar não define numeração: só pacientes ordenados manualmente a recebem.
    const numerado=ordemValida(x.dados.perfilPacienteP6?.ordem)!==null
    const ordemGrupo=numerado?++grupo:undefined,ordemGeral=numerado?++geral:undefined
    return {leito:x.leito,categoria:id,ordem:ordemGrupo,ordemGrupo,ordemGeral,rotulo}
   })
 })
}
export function mapaPerfisP6(estados:Record<number,LeitoState>):Record<number,ResumoPerfilP6>{
 return Object.fromEntries(listarPerfisP6(estados).map(x=>[x.leito,x]))
}

/** Classificação independente de posição. Não mexe nos classificados sem ordem
 * nem altera numeração já salva enquanto o perfil não muda. */
export function classificarPerfilP6(estados:Record<number,LeitoState>,leito:number,categoria:CategoriaPerfilP6|null){
 const atual=estados[leito]
 if(!atual?.nomeCompleto?.trim())return [] as Array<{leito:number;perfil:PerfilPacienteP6|null}>
 const anterior=atual.perfilPacienteP6
 if((anterior?.categoria||null)===categoria)return [] as Array<{leito:number;perfil:PerfilPacienteP6|null}>
 const mudancas:Array<{leito:number;perfil:PerfilPacienteP6|null}>=[{leito,perfil:categoria?{categoria}:null}]
 if(anterior?.categoria){
  const restantes=listarPerfisP6(estados).filter(x=>x.categoria===anterior.categoria&&x.leito!==leito&&x.ordemGrupo!==undefined)
  for(const [i,entry] of restantes.entries()){
   if(estados[entry.leito]?.perfilPacienteP6?.ordem!==i+1)
    mudancas.push({leito:entry.leito,perfil:{categoria:anterior.categoria,ordem:i+1}})
  }
 }
 return mudancas
}

/** Reorders one patient without changing the physical beds. Existing members
 * of either affected category are renumbered with unique positions. */
export function reordenarPerfisP6(estados:Record<number,LeitoState>,leito:number,categoria:CategoriaPerfilP6|null,posicao:number){
 const paciente=estados[leito]
 if(!paciente?.nomeCompleto?.trim())return [] as Array<{leito:number;perfil:PerfilPacienteP6|null}>
 const classificados=listarPerfisP6(estados).filter(x=>x.leito!==leito&&x.ordemGrupo!==undefined)
 const anterior=paciente.perfilPacienteP6?.categoria
 const grupos=Object.fromEntries(PERFIS_P6.map(c=>[c.id,classificados.filter(x=>x.categoria===c.id).map(x=>x.leito)])) as Record<CategoriaPerfilP6,number[]>
 if(categoriaValidaP6(categoria)){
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
 return resumo?resumo.rotulo+(resumo.ordemGrupo?' '+resumo.ordemGrupo:' · ordem pendente'):''
}
