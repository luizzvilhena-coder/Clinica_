import {itemPrescricaoCuidadoP6} from './cuidados-prescricao-p6'
import {ordenarPrescricaoSOS} from './prescricao-padrao'
import {prescricaoVisualAtual,type LeitoState} from './uti'

const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
export const ordemEncerradaP6=(v:string)=>/\b(?:SUSPENS[OA]|SUSPENDER|ENCERRAD[OA]|DESCONTINUAD[OA]|NAO ADMINISTRAR|NAO USAR|STOP)\b/.test(normalizar(v))
const condicional=/\b(?:S[. /-]*O[. /-]*S|A[. /-]*C[. /-]*M|S\s*\/?\s*N|SE NECESSARI[OA]|SE (?:HOUVER NECESSIDADE|DOR|FEBRE|NAUSEA|VOMITO|AGITACAO|CONVULSAO)|A CRITERIO (?:DO )?MEDICO)\b/
const outroTopico=/^(?:\d+[.)]\s*)?(?:DIETA|HIDRATACAO|HEMODIALISE|RESTRICAO HIDRICA)\b/

// Não deduzir a dose a partir da apresentação nem converter ampolas.
// A linha pode já conter a via e o horário digitados antes da edição por campos.
function juntarCampos(texto:string,campos:(string|undefined)[]){
 const partes=[texto]
 const chave=(v:string)=>normalizar(v).replace(/(\d)\s+(?=(?:MG|MCG|G|UI|ML|H)\b)/g,'$1').replace(/\s*\/\s*/g,'/')
 for(const valor of campos){
  const campo=valor?.trim()
  if(!campo||/^[-–—]+$/.test(campo))continue
  const literal=chave(campo).replace(/[.*+?^$()|[\]\\]/g,'\\$&')
  if(!new RegExp('(?:^|[\\s;:()—–]|(?<!\\d),)'+literal+'(?=$|[\\s;:()—–]|,(?!\\d))').test(chave(partes.join(' '))))partes.push(campo)
 }
 return partes.join(' · ')
}

/** A passagem reflete a prescrição atual. Horário em branco não é uma marcação SOS. */
export function medicacoesPassagemP6(s:LeitoState):string[]{
 return ordenarPrescricaoSOS(prescricaoVisualAtual(s),s).flatMap(item=>{
  const texto=item.texto.trim()
  if(!texto||itemPrescricaoCuidadoP6(item)||outroTopico.test(normalizar(item.sourceText||texto)))return []
  const d=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
  const flags=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]
  if(flags?.sos||flags?.acm)return []
  const nome=texto.replace(/^(?:PROFILAXIA (?:TEV|LAMG)|ANTIBI[ÓO]TICO):\s*/i,'').replace(/\s*\(IN[IÍ]CIO:\s*[^)]*\)/gi,'').trim()
  if(!nome)return []
  const quantidade=d?.quantidade?.trim()?[d.quantidade,d.unidade].filter(Boolean).join(' '):''
  const apresentacao=!d?.dose?.trim()&&d?.apresentacao?.trim()&&!normalizar(nome).includes(normalizar(d.apresentacao))
    ?'APRES. '+d.apresentacao.trim():''
  const linha=juntarCampos(nome,[d?.dose,apresentacao,quantidade,d?.diluicao,d?.via,d?.aprazamento,d?.modoAdministracao])
  if(condicional.test(normalizar(linha))||ordemEncerradaP6(linha))return []
  return [linha]
 })
}

export type PreparoPassagemP6={setor:string;aguardar:(numero:number,gravacao:Promise<boolean>)=>void}

/** Aguardar apenas leitos cuja prescrição mudou antes de consultar a lista no banco. */
export async function aguardarPrescricoesP6(setor:string){
 if(typeof window==='undefined')return
 const pendentes:Promise<number>[]=[]
 const detalhe:PreparoPassagemP6={setor,aguardar:(numero,gravacao)=>{
  pendentes.push(gravacao.then(ok=>ok?0:numero,()=>numero))
 }}
 window.dispatchEvent(new CustomEvent('uti:preparar-passagem',{detail:detalhe}))
 const falhas=(await Promise.all(pendentes)).filter(Boolean)
 if(falhas.length)throw Error('Prescrição ainda não confirmada nos leitos '+falhas.join(', ')+'. Confira o salvamento e gere a passagem novamente.')
}
