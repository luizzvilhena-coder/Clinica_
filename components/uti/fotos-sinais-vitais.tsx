'use client'
import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Camera,Clock,Image as ImageIcon,X} from 'lucide-react'
import type {LeitoState} from '@/lib/uti'
import {rotaSetor} from '@/lib/setores-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {SectionProps} from './types'

type Foto=NonNullable<LeitoState['fotosSinaisVitais']>[number]
const dataBR=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d

// Leave room for multipart fields below the hosting platform's request limit.
export async function prepararFoto(file: File): Promise<Blob> {
 const limite = 4_000_000
 if (file.size <= limite) return file
 const url = URL.createObjectURL(file)
 try {
  const imagem = new Image()
  imagem.src = url
  try { await imagem.decode() } catch { throw Error('Não foi possível reduzir esta imagem. Exporte a foto como JPEG e tente novamente.') }
  const escala = Math.min(1, 3200 / Math.max(imagem.naturalWidth, imagem.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala))
  canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala))
  const contexto = canvas.getContext('2d')
  if (!contexto) throw Error('Não foi possível preparar a imagem neste navegador.')
  contexto.fillStyle = '#fff'
  contexto.fillRect(0, 0, canvas.width, canvas.height)
  contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height)
  for (const qualidade of [0.9, 0.8, 0.65]) {
   const copia = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', qualidade))
   if (copia && copia.size <= limite) return copia
  }
  throw Error('A imagem continua grande. Selecione uma cópia menor para enviar.')
 } finally { URL.revokeObjectURL(url) }
}

/** Os binários ficam no Storage privado; o prontuário armazena apenas referências. */
export function FotosSinaisVitais({s,update,confirmarSalvamento,hoje,numero,setor='UTI',tipo='sinais',enfermariaLegada=false,compacto=false}:Pick<SectionProps,'s'|'update'|'confirmarSalvamento'|'hoje'|'numero'|'setor'>&{tipo?:'sinais'|'glicemia';enfermariaLegada?:boolean;compacto?:boolean}){
 const campo=tipo==='glicemia'?'fotosGlicemiaP6':'fotosSinaisVitais'
 const titulo=tipo==='glicemia'?'glicemia':'sinais vitais'
 const endpoint=rotaSetor('/api/foto-sinais-vitais',setor)+(tipo==='glicemia'?'&tipo=glicemia':'')+(enfermariaLegada&&setor==='Enfermaria'?'&origem=enfermaria-legada':'')
 const identidade=identidadeCondutas(numero||0,setor,s)
 const arquivoRef=useRef<HTMLInputElement>(null)
 const [data,setData]=useState(hoje)
 const [enviando,setEnviando]=useState(false)
 const [excluindoId,setExcluindoId]=useState<string|null>(null)
 const [mensagem,setMensagem]=useState('')
 const [erro,setErro]=useState('')
 const [selecionada,setSelecionada]=useState<string|null>(null)
 const fotos=Array.isArray(s[campo])?(s[campo]||[]).filter(x=>x&&typeof x.id==='string'&&typeof x.data==='string'):[]
 const ordenadas=[...fotos].sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||0)-(a.criadoEm||0))
 const fotoAberta=selecionada?fotos.find(f=>f.id===selecionada):undefined
 const cadastrado=Boolean(numero&&s.nomeCompleto?.trim()&&s.dataNascimento?.trim())
 const enviar=async(file:File|null)=>{
  if(!file||!numero)return
  setErro('');setMensagem('')
  if(!cadastrado){setErro('Salve primeiro o nome e a data de nascimento do paciente.');return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data)){setErro('Escolha a data da foto.');return}
  if(file.size>10*1024*1024){setErro('A imagem excede 10 MB.');return}
  if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type)){setErro('Formato não aceito. Use JPEG, PNG, WEBP ou HEIC.');return}
  setEnviando(true)
  try{
   const dados=new FormData()
   const fotoEnvio = await prepararFoto(file)
   dados.set('foto', fotoEnvio, fotoEnvio === file ? file.name : 'foto.jpg')
   dados.set('numero',String(numero))
   dados.set('nomeCompleto',s.nomeCompleto)
   dados.set('dataNascimento',s.dataNascimento)
   dados.set('data',data)
   const resp=await fetch(endpoint,{method:'POST',body:dados,cache:'no-store'})
   const json=await resp.json().catch(()=>({}))
   if(resp.status===413)throw Error('O servidor recusou o tamanho da imagem. Tente uma cópia menor.')
   if(!resp.ok||!json.foto)throw Error(String(json.error||'Não foi possível armazenar a foto.'))
   const foto=json.foto as Foto
   update(atual=>identidadeCondutas(numero||0,setor,atual)!==identidade?atual:({...atual,[campo]:[...(atual[campo]||[]).filter(f=>f.id!==foto.id),foto]}))
   if(confirmarSalvamento){
    const ok=await confirmarSalvamento(atual=>Boolean(atual[campo]?.some(f=>f.id===foto.id)))
    setMensagem(ok?'Foto salva e vinculada ao prontuário.':'Foto armazenada, mas vínculo ainda não confirmado no banco. Use Salvar prontuário.')
   }else setMensagem('Foto armazenada. Confira o salvamento do prontuário.')
  }catch(e){setErro(e instanceof Error?e.message:'Erro ao salvar a foto.')}
  finally{setEnviando(false)}
 }
 const excluir=async(foto:Foto)=>{
  if(!numero||excluindoId||enviando)return
  if(!window.confirm('Excluir permanentemente esta foto de '+dataBR(foto.data)+'? As outras fotos e registros permanecerão intactos.'))return
  setErro('');setMensagem('');setExcluindoId(foto.id)
  try{
   const resp=await fetch(endpoint,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({numero,id:foto.id,nomeCompleto:s.nomeCompleto,dataNascimento:s.dataNascimento}),cache:'no-store'})
   const json=await resp.json().catch(()=>({}))
   if(!resp.ok)throw Error(String(json.error||'Não foi possível excluir a foto.'))
   update(atual=>identidadeCondutas(numero||0,setor,atual)!==identidade?atual:({...atual,[campo]:(atual[campo]||[]).filter(item=>item.id!==foto.id)}))
   if(selecionada===foto.id)setSelecionada(null)
   if(confirmarSalvamento){
    const ok=await confirmarSalvamento(atual=>!(atual[campo]||[]).some(item=>item.id===foto.id))
    setMensagem(ok?'Foto excluída e histórico atualizado no banco.':'Arquivo excluído, mas a atualização do histórico ainda não foi confirmada. Use Salvar prontuário.')
   }else setMensagem('Arquivo excluído. Confira o salvamento do prontuário.')
  }catch(e){setErro(e instanceof Error?e.message:'Erro ao excluir foto.')}
  finally{setExcluindoId(null)}
 }
 return <section aria-label={"Fotos de "+titulo} className={compacto?"min-w-0 space-y-1":"mb-2 rounded-lg border border-primary/25 bg-primary/5 p-2"}>
  <div className="flex flex-wrap items-center justify-between gap-2">
   {!compacto&&<div className="min-w-0"><strong className="text-xs font-extrabold uppercase text-primary">Fotos salvas · {titulo}</strong><p className="text-[10px] text-muted-foreground">Somente imagem e data · sem leitura por IA</p></div>}
   <button type="button" disabled={!cadastrado||enviando} onClick={()=>arquivoRef.current?.click()} className={compacto?"inline-flex w-full min-h-9 items-center justify-center gap-1 rounded-md border border-primary bg-card px-1 py-1 text-xs font-bold text-primary disabled:opacity-50":"p6-adicionar-foto inline-flex min-h-14 min-w-48 items-center justify-center gap-2 rounded-md border border-primary bg-card px-5 py-2 text-sm font-bold text-primary disabled:opacity-50"}><Camera size={15} aria-hidden="true"/>{enviando?'Salvando...':'+ Adicionar foto'}</button>
  </div>
  <label className={compacto?"block text-[10px] font-semibold":"mt-1.5 block text-[10px] font-semibold"}>Data da foto <input aria-label="Data da foto" type="date" value={data} onChange={e=>setData(e.target.value)} className={compacto?"block w-full min-w-0 rounded border bg-background px-1 text-xs":"ml-1 h-8 rounded border bg-background px-1 text-xs"}/></label>
  <input ref={arquivoRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label={"Escolher foto de "+titulo} className="hidden" onChange={e=>{const file=e.currentTarget.files?.[0]||null;e.currentTarget.value='';void enviar(file)}}/>
  {!cadastrado&&!compacto&&<p className="mt-1 text-[10px] text-muted-foreground">É necessário salvar nome e nascimento antes de anexar fotos.</p>}
  {erro&&<p role="alert" className="mt-1 text-[11px] font-bold text-destructive">{erro}</p>}
  {mensagem&&<p role="status" className="mt-1 text-[11px] font-bold text-primary">{mensagem}</p>}
  {(!compacto||ordenadas.length>0)&&<details className="p6-historico-fotos mt-2 rounded-md border border-border/70 bg-card">
   <summary className="cursor-pointer px-2 py-1.5 text-xs font-bold uppercase"><span className="p6-historico-titulo"><Clock aria-hidden="true" className="p6-historico-icone"/><span>Histórico de fotos ({ordenadas.length})</span></span></summary>
   <div className="max-h-48 space-y-1 overflow-y-auto border-t p-1.5">
    {ordenadas.length?ordenadas.map((foto,i)=><div key={foto.id} className="flex w-full items-center gap-1.5 rounded border border-border/60 bg-background p-1 text-[11px]">
     <button type="button" disabled={Boolean(excluindoId)} className="flex min-w-0 flex-1 items-center gap-2 rounded px-1.5 py-1 text-left hover:bg-primary/5 disabled:opacity-50" onClick={()=>setSelecionada(foto.id)}><ImageIcon size={15} className="shrink-0 text-primary"/><span className="min-w-0 flex-1">Foto {i+1} · {dataBR(foto.data)}</span><span className="text-[9px] font-semibold text-primary">Abrir</span></button>
     <button type="button" disabled={Boolean(excluindoId)||enviando} aria-label={'Excluir foto de '+dataBR(foto.data)} onClick={()=>void excluir(foto)} className="min-h-8 shrink-0 rounded border border-red-500/40 px-2 text-[10px] font-bold text-red-700 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300">{excluindoId===foto.id?'Excluindo...':'Excluir'}</button>
    </div>):<p className="p-2 text-[11px] text-muted-foreground">Nenhuma foto salva para este paciente.</p>}
   </div>
  </details>}
  {fotoAberta&&numero&&typeof document!=='undefined'&&createPortal(<div role="dialog" aria-modal="true" aria-label={'Foto de '+titulo+' · '+dataBR(fotoAberta.data)} className="fixed inset-0 z-[16000] flex flex-col items-center justify-center bg-black/90 p-3" onClick={()=>setSelecionada(null)}><div className="mb-2 flex w-full max-w-4xl items-center justify-between gap-2 text-white"><strong className="text-sm">{titulo.toUpperCase()} · {dataBR(fotoAberta.data)}</strong><div className="flex items-center gap-1.5"><button type="button" disabled={Boolean(excluindoId)} aria-label="Excluir foto aberta" onClick={()=>void excluir(fotoAberta)} className="rounded border border-red-300/70 px-3 py-2 text-xs font-bold text-red-100 disabled:opacity-50">{excluindoId===fotoAberta.id?'Excluindo...':'Excluir foto'}</button><button type="button" aria-label="Fechar foto" onClick={()=>setSelecionada(null)} className="inline-flex items-center gap-1 rounded border border-white/50 px-3 py-2 text-xs font-bold"><X size={16}/>Fechar</button></div></div><img src={`${endpoint}&numero=${numero}&id=${encodeURIComponent(fotoAberta.id)}`} alt={'Foto de '+titulo+' em '+dataBR(fotoAberta.data)} className="max-h-[85dvh] max-w-full object-contain" onClick={e=>e.stopPropagation()}/></div>,document.body)}
 </section>
}
