'use client'
import {useEffect,useRef,useState} from 'react'
import {Camera} from 'lucide-react'
import {prepararFoto} from './fotos-sinais-vitais'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {rotaSetor} from '@/lib/setores-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {LeitoState} from '@/lib/uti'
export type FotoEspecialistaP6=NonNullable<LeitoState['fotosSinaisVitais']>[number]
export type FotoPendenteP6={id:string;file:File;url:string;enviada?:FotoEspecialistaP6}
export async function enviarFotosEspecialistaP6(s:LeitoState,numero:number,data:string,pendentes:FotoPendenteP6[],setor='Enfermaria'){
 const fotos:FotoEspecialistaP6[]=[]
 if(pendentes.length&&(!s.nomeCompleto?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(data)))throw Error('Salve a identificação do paciente e informe a data da avaliação.')
 for(const item of pendentes){
  if(item.enviada){fotos.push(item.enviada);continue}
  const form=new FormData(),blob=await prepararFoto(item.file)
  form.set('foto',blob,blob===item.file?item.file.name:'foto.jpg')
  form.set('numero',String(numero));form.set('nomeCompleto',s.nomeCompleto);form.set('identidade',identidadeCondutas(numero,setor,s));form.set('data',data)
  const res=await fetch(rotaSetor('/api/foto-especialista',setor),{method:'POST',body:form,cache:'no-store'})
  const json=await res.json().catch(()=>({}))
  if(!res.ok||!json.foto)throw Error(String(json.error||'Não foi possível salvar a foto.'))
  item.enviada=json.foto;fotos.push(json.foto)
 }
 return fotos
}
async function imagemParaLeitura(blob:Blob){
 const url=URL.createObjectURL(blob)
 try{
  const img=new Image();img.src=url;await img.decode()
  const escala=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*escala));canvas.height=Math.max(1,Math.round(img.naturalHeight*escala))
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível preparar a foto para leitura.')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',.85)
 }finally{URL.revokeObjectURL(url)}
}
type Props={s:LeitoState;numero:number;setor?:string;avaliacaoId:string;especialidade:string;data:string;fotos:FotoEspecialistaP6[];pendentes:FotoPendenteP6[];onChange:(v:FotoPendenteP6[])=>void;onFotos:(v:FotoEspecialistaP6[])=>void;onTranscricao?:(texto:string)=>void;onExcluirSalva?:(foto:FotoEspecialistaP6)=>Promise<void>;desabilitado:boolean}
export function FotosEspecialistaP6({s,numero,setor='Enfermaria',avaliacaoId,especialidade,data,fotos,pendentes,onChange,onFotos,onTranscricao,onExcluirSalva,desabilitado}:Props){
 const input=useRef<HTMLInputElement>(null),montado=useRef(true),controller=useRef<AbortController|null>(null)
 const [erro,setErro]=useState(''),[ocupado,setOcupado]=useState(false),[transcricao,setTranscricao]=useState('')
 useEffect(()=>{montado.current=true;return()=>{montado.current=false;controller.current?.abort()}},[])
 const locais=pendentes.map(p=>({id:p.id,data,criadoEm:0,caminho:'',formato:p.file.type}))
 const urls=Object.fromEntries(pendentes.map(p=>[p.id,p.url]))
 const bloqueado=desabilitado||ocupado
 const transcrever=async(id:string)=>{
  if(bloqueado)return
  setErro('');setOcupado(true);setTranscricao('');const abort=new AbortController();controller.current=abort
  try{
   const local=pendentes.find(p=>p.id===id)
   let blob:Blob
   if(local)blob=local.file
   else{const r=await fetch(rotaSetor('/api/foto-especialista',setor)+'&numero='+numero+'&avaliacaoId='+encodeURIComponent(avaliacaoId)+'&id='+encodeURIComponent(id),{cache:'no-store',signal:abort.signal});if(!r.ok)throw Error('Não foi possível abrir esta foto.');blob=await r.blob()}
   const imagem=await imagemParaLeitura(blob)
   const r=await fetch(rotaSetor('/api/foto-clinica',setor),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo:'especialista',imagem}),signal:abort.signal})
   const json=await r.json();if(!r.ok)throw Error(json.error||'Falha na transcrição.')
   const texto=String(json.campos?.texto||'').trim();if(!texto)throw Error('Nenhum texto foi reconhecido. A foto foi mantida.')
   if(montado.current)setTranscricao([texto,...(Array.isArray(json.observacoes)?json.observacoes.filter((v:unknown)=>typeof v==='string').map((v:string)=>'[Conferir: '+v+']'):[])].join('\n'))
  }catch(e){if(montado.current&&!abort.signal.aborted)setErro(e instanceof Error?e.message:'Falha na leitura. A foto foi mantida.')}
  finally{if(montado.current)setOcupado(false)}
 }
 return <div className="flex flex-wrap items-center justify-end gap-1">
  <button type="button" disabled={bloqueado} onClick={()=>input.current?.click()} className="p6-adicionar-foto inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-primary bg-card px-3 py-1 text-xs font-bold text-primary disabled:opacity-50" data-p6-acao="incluir"><Camera size={15}/>+ Adicionar fotos</button>
  <input ref={input} aria-label="Anexar fotos da avaliação de especialista" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden" onChange={e=>{const arquivos=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';const validos=arquivos.filter(x=>x.size>0&&x.size<=10*1024*1024&&['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(x.type));setErro(validos.length!==arquivos.length?'Uma ou mais imagens não são aceitas (até 10 MB).':'');onChange([...pendentes,...validos.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file)}))])}}/>
  {fotos.length+pendentes.length>0&&<><FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} fotosAnexadas={[...fotos,...locais]} avaliacaoId={avaliacaoId} titulo={especialidade} urlsLocais={urls} rotulo={'Ver fotos ('+(fotos.length+pendentes.length)+')'}/><details className="w-full text-right"><summary className="cursor-pointer text-[10px]">Gerenciar fotos / transcrever depois</summary><p className="py-1 text-xs">Pode salvar só as fotos. A transcrição por IA é opcional; revise o texto antes de usar. Excluir foto não apaga a avaliação escrita.</p>{[...fotos,...locais].map((foto,i)=><div key={foto.id} className="flex flex-wrap justify-end gap-2 py-1" data-p6-acoes="campo"><span>Foto {i+1}</span>{onTranscricao&&<button type="button" disabled={bloqueado} className="rounded border px-2 py-1" onClick={()=>void transcrever(foto.id)} data-p6-acao="secundaria">Transcrever foto</button>}<button type="button" disabled={bloqueado} className="rounded border px-2 py-1 text-destructive" onClick={async()=>{if(!window.confirm('Excluir esta foto? O texto da avaliação será mantido.'))return;const local=pendentes.find(p=>p.id===foto.id);if(local){URL.revokeObjectURL(local.url);onChange(pendentes.filter(p=>p.id!==foto.id))}else{setOcupado(true);setErro('');try{if(onExcluirSalva)await onExcluirSalva(foto);else onFotos(fotos.filter(f=>f.id!==foto.id))}catch(e){if(montado.current)setErro(e instanceof Error?e.message:'Falha ao excluir foto')}finally{if(montado.current)setOcupado(false)}}}} data-p6-acao="perigo">Excluir foto</button></div>)}</details></>}
  {ocupado&&<p role="status" className="w-full text-xs">Processando foto...</p>}
  {transcricao&&<div className="w-full space-y-1 rounded border p-2"><label className="block text-xs">Revisar transcrição<textarea aria-label="Revisar transcrição da foto do especialista" rows={8} value={transcricao} onChange={e=>setTranscricao(e.target.value)} className="w-full rounded border bg-background p-2"/></label><div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1" onClick={()=>setTranscricao('')} data-p6-acao="cancelar">Cancelar transcrição</button><button type="button" disabled={bloqueado||!transcricao.trim()} className="rounded border px-2 py-1" onClick={()=>{onTranscricao?.(transcricao.trim());setTranscricao('')}} data-p6-acao="principal">Adicionar ao texto da avaliação</button></div></div>}
  {erro&&<span role="alert" className="w-full text-xs text-destructive">{erro}</span>}
 </div>
}
