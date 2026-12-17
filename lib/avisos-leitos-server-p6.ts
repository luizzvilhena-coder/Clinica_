import {supabaseServer} from './supabase-server'

// Canal privado entre servidores. Não transmitir identificadores, leitos ou
// dados clínicos. O navegador sempre consulta de novo a rota autenticada.
function canalDoSetor(setor:string){
 const db=supabaseServer()
 const canal=db.channel('clinica-p6-leitos-'+encodeURIComponent(setor),{config:{private:true}})
 return {db,canal}
}

export async function avisarGravacaoP6(setor:string){
 try{
  const {canal}=canalDoSetor(setor)
  await canal.httpSend('alteracao',{reler:true},{timeout:2200})
 }catch{
  // A gravação já terminou. As consultas periódicas continuam independentes.
 }
}

export function ouvirGravacoesP6(setor:string,signal:AbortSignal){
 const {db,canal}=canalDoSetor(setor)
 const encoder=new TextEncoder()
 let fechar:()=>void
 const stream=new ReadableStream<Uint8Array>({
  start(controller){
   let encerrado=false
   const enviar=(dado:string)=>{if(!encerrado)controller.enqueue(encoder.encode(dado+'\n\n'))}
   const ping=setInterval(()=>enviar(': ativo'),15000)
   const fim=setTimeout(()=>fechar(),50000)
   fechar=()=>{
    if(encerrado)return
    encerrado=true
    clearTimeout(fim)
    clearInterval(ping)
    signal.removeEventListener('abort',fechar)
    try{controller.close()}catch{}
    void db.removeChannel(canal).catch(()=>{}).finally(()=>db.realtime.disconnect())
   }
   if(signal.aborted){fechar();return}
   signal.addEventListener('abort',fechar,{once:true})
   enviar('retry: 2000')
   try{
    canal.on('broadcast',{event:'alteracao'},()=>enviar('data: reler')).subscribe(status=>{
     if(status==='TIMED_OUT'||status==='CHANNEL_ERROR'||status==='CLOSED'){
      enviar('retry: 30000')
      fechar()
     }
    })
   }catch{enviar('retry: 30000');fechar()}
  },
  cancel(){fechar()}
 })
 return new Response(stream,{headers:{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'private, no-store, no-transform','X-Accel-Buffering':'no'}})
}
