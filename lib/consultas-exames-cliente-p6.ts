// Compartilhar o limite por aba, inclusive entre laboratório e imagem.
// Nenhum resultado ou identificador de paciente fica na fila após a consulta.
export function filaConsultasExamesP6(agora=Date.now){
 let pendentes=0,liberarEm=0,falhas=0
 const fila:Array<()=>void>=[]
 const avancar=()=>{while(pendentes<3&&fila.length)fila.shift()!()}
 function executar(vigente:()=>boolean,operacao:()=>Promise<Response>,manual=false){
  return new Promise<Response|null>((resolver,rejeitar)=>{
   const iniciar=()=>{
    if(!vigente()||(!manual&&agora()<liberarEm)){resolver(null);return}
    pendentes++
    const falhou=()=>{
     if(agora()<liberarEm)return
     liberarEm=agora()+Math.min(60000,10000*2**falhas)
     falhas=Math.min(3,falhas+1)
    }
    void Promise.resolve().then(operacao).then(r=>{
     if(r.status>=500||r.status===429||r.status===408)falhou()
     else if(r.ok){falhas=0;liberarEm=0}
     resolver(r)
    },erro=>{falhou();rejeitar(erro)}).finally(()=>{pendentes--;avancar()})
   }
   if(manual)fila.unshift(iniciar)
   else fila.push(iniciar)
   avancar()
  })
 }
 return {executar,espera:()=>Math.max(0,liberarEm-agora())}
}
export const filaExamesAbaP6=filaConsultasExamesP6()
