export function destinoLeitoBundle(leitos:readonly number[],atual:number,tecla:string){
 if(!leitos.length||!['ArrowLeft','ArrowRight'].includes(tecla))return atual
 const indice=leitos.indexOf(atual)
 return leitos[(Math.max(0,indice)+(tecla==='ArrowRight'?1:-1)+leitos.length)%leitos.length]
}
export function indiceSecaoBundle(atual:number,total:number,tecla:string){
 if(!total)return -1
 if(atual<0)return 0
 return Math.max(0,Math.min(total-1,atual+(tecla==='ArrowDown'?1:-1)))
}
export const topicoEditorBundle=(id:string)=>id==='dieta'?'6':id==='hidratacao'?'bundle-hidratacao':id
