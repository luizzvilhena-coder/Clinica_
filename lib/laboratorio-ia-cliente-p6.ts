import type {BlocoLabGasoP6} from './laboratorio-gasometria-p6'
export async function lerLaboratorioComIAP6(texto:string,signal?:AbortSignal):Promise<{blocos:BlocoLabGasoP6[];pendencias:string[]}>{
 const response=await fetch('/api/importar-laboratorio-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto}),signal})
 const json=await response.json().catch(()=>({}))
 if(!response.ok)throw Error(json.error||'Não foi possível ler os exames com IA. O texto original foi preservado.')
 if(!Array.isArray(json.blocos)||!json.blocos.length)throw Error('Nenhuma coleta foi identificada. O texto original foi preservado.')
 return {blocos:json.blocos,pendencias:Array.isArray(json.pendencias)?json.pendencias:[]}
}
