'use client'
import {useEffect,useRef,useState} from 'react'
import {Camera} from 'lucide-react'
import {prepararFoto} from './fotos-sinais-vitais'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import type {LeitoState} from '@/lib/uti'
export type FotoEspecialistaP6=NonNullable<LeitoState['fotosSinaisVitais']>[number]
export type FotoPendenteP6={id:string;file:File;url:string}
export async function enviarFotosEspecialistaP6(s:LeitoState,numero:number,data:string,pendentes:FotoPendenteP6[]){
 const fotos:FotoEspecialistaP6[]=[]
 if(pendentes.length&&(!s.nomeCompleto?.trim()||!s.dataNascimento||!/^\d{4}-\d{2}-\d{2}$/.test(data)))throw Error('Salve nome e nascimento do paciente e informe a data da avaliação.')
 for(const item of pendentes){
  const form=new FormData(),blob=await prepararFoto(item.file)
  form.set('foto',blob,blob===item.file?item.file.name:'foto.jpg')
  form.set('numero',String(numero));form.set('nomeCompleto',s.nomeCompleto);form.set('dataNascimento',s.dataNascimento);form.set('data',data)
  const res=await fetch('/api/foto-especialista?setor=Enfermaria',{method:'POST',body:form,cache:'no-store'})
  const json=await res.json().catch(()=>({}))
  if(!res.ok||!json.foto)throw Error(String(json.error||'Não foi possível salvar a foto.'))
  fotos.push(json.foto)
 }
 return fotos
}
export function FotosEspecialistaP6({s,numero,avaliacaoId,especialidade,data,fotos,pendentes,onChange,onFotos,desabilitado}:{s:LeitoState;numero:number;avaliacaoId:string;especialidade:string;data:string;fotos:FotoEspecialistaP6[];pendentes:FotoPendenteP6[];onChange:(v:FotoPendenteP6[])=>void;onFotos:(v:FotoEspecialistaP6[])=>void;desabilitado:boolean}){
 const input=useRef<HTMLInputElement>(null)
 const [erro,setErro]=useState('')
 const locais=pendentes.map(p=>({id:p.id,data,criadoEm:0,caminho:'',formato:p.file.type}))
 const urls=Object.fromEntries(pendentes.map(p=>[p.id,p.url]))
 return <div className="flex flex-wrap items-center justify-end gap-1">
  <button type="button" disabled={desabilitado} onClick={()=>input.current?.click()} className="p6-adicionar-foto inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-primary bg-card px-3 py-1 text-xs font-bold text-primary disabled:opacity-50"><Camera size={15}/>+ Adicionar foto</button>
  <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden" onChange={e=>{const arquivos=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';const validos=arquivos.filter(x=>x.size>0&&x.size<=10*1024*1024&&['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(x.type));setErro(validos.length!==arquivos.length?'Uma ou mais imagens não são aceitas (até 10 MB).':'');onChange([...pendentes,...validos.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file)}))])}}/>
  {fotos.length+pendentes.length>0&&<><FotoSinaisVitaisResumo s={s} numero={numero} setor="Enfermaria" fotosAnexadas={[...fotos,...locais]} avaliacaoId={avaliacaoId} titulo={especialidade} urlsLocais={urls} rotulo={'Ver fotos ('+(fotos.length+pendentes.length)+')'}/><details className="w-full text-right"><summary className="cursor-pointer text-[10px]">Gerenciar anexos</summary>{[...fotos,...locais].map((foto,i)=><div key={foto.id} className="flex justify-end gap-2 py-1"><span>Foto {i+1}</span><button type="button" disabled={desabilitado} className="text-destructive underline" onClick={()=>{if(!window.confirm('Retirar esta foto da avaliação?'))return;const local=pendentes.find(p=>p.id===foto.id);if(local){URL.revokeObjectURL(local.url);onChange(pendentes.filter(p=>p.id!==foto.id))}else onFotos(fotos.filter(f=>f.id!==foto.id))}}>Retirar</button></div>)}</details></>}
  {erro&&<span role="alert" className="w-full text-xs text-destructive">{erro}</span>}
 </div>
}
