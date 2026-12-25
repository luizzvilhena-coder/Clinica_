export type EstadoContinuacaoP6={
 identidade:string;unidade:string;estado:string;solicitadoEm:number;tentarEm?:number;
 concluidos?:string[];laboratorio?:{id:string}[];imagens?:{id:string;estado:string}[]
}
export const PAUSA_CONTINUACAO_P6=2000
export function compararFilaExamesP6(a:{estado?:{prioridade?:boolean;estado:string;terminadoEm?:number}},b:{estado?:{prioridade?:boolean;estado:string;terminadoEm?:number}}){
 return Number(!!b.estado?.prioridade)-Number(!!a.estado?.prioridade)||(a.estado?.estado==='fila'?0:1)-(b.estado?.estado==='fila'?0:1)||(a.estado?.terminadoEm||0)-(b.estado?.terminadoEm||0)
}
export function consultaPedeRetomadaP6(c:EstadoContinuacaoP6|null|undefined,agora=Date.now()){
 if(!c)return false
 if(c.estado==='consultando')return c.solicitadoEm<=agora-270000
 return ['fila','parcial','erro'].includes(c.estado)&&(!c.tentarEm||c.tentarEm<=agora)
}
const mesma=(a:EstadoContinuacaoP6,b:EstadoContinuacaoP6|null)=>!!b&&a.identidade===b.identidade&&a.unidade===b.unidade&&a.solicitadoEm===b.solicitadoEm
const progresso=(c:EstadoContinuacaoP6)=>JSON.stringify([c.concluidos||[],(c.laboratorio||[]).map(b=>b.id),(c.imagens||[]).filter(e=>e.estado==='liberado').map(e=>e.id)])
export async function manterConsultaAtivaP6(o:{
 executar:()=>Promise<number|undefined>;
 ler:()=>Promise<EstadoContinuacaoP6|null>;
 preparar:(c:EstadoContinuacaoP6)=>Promise<EstadoContinuacaoP6|null>;
 limite:number;agora?:()=>number;aguardar?:(ms:number)=>Promise<void>
}):Promise<void>{
 const agora=o.agora||Date.now,aguardar=o.aguardar||((ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms)))
 let esperado=await o.ler(),assinatura='',repeticoes=0
 while(esperado&&agora()<o.limite-65000){
  const antes=await o.ler()
  if(!mesma(esperado,antes))return
  const tentativa=await o.executar()
  const atual=await o.ler()
  if(tentativa===undefined||!atual||atual.identidade!==esperado.identidade||atual.unidade!==esperado.unidade||atual.solicitadoEm!==tentativa||atual.estado!=='parcial')return
  const marca=progresso(atual)
  repeticoes=marca===assinatura?repeticoes+1:0;assinatura=marca
  const pausa=Math.min(15000,PAUSA_CONTINUACAO_P6*2**Math.min(repeticoes,3))
  if(atual.tentarEm&&atual.tentarEm>agora()+pausa)return
  if(agora()+pausa>=o.limite-65000)return
  await aguardar(pausa)
  if(!mesma(atual,await o.ler()))return
  esperado=await o.preparar(atual)
  if(!esperado||esperado.identidade!==atual.identidade||esperado.unidade!==atual.unidade||esperado.estado!=='fila')return
 }
}
