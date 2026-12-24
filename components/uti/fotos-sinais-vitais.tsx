'use client'
import {alinharAcoesDireitaP6} from './form'
import {useRef,useState} from 'react'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {Camera,Image as ImageIcon} from 'lucide-react'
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
 const [adicionando,setAdicionando]=useState(false)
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
   setAdicionando(false)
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
   setSelecionada(null)
   if(confirmarSalvamento){
    const ok=await confirmarSalvamento(atual=>!(atual[campo]||[]).some(item=>item.id===foto.id))
    setMensagem(ok?'Foto excluída e prontuário atualizado.':'Arquivo excluído, mas a atualização do prontuário ainda não foi confirmada. Use Salvar prontuário.')
   }else setMensagem('Arquivo excluído. Confira o salvamento do prontuário.')
  }catch(e){setErro(e instanceof Error?e.message:'Erro ao excluir foto.')}
  finally{setExcluindoId(null)}
 }
 const recente=ordenadas[0]
 return <section aria-label={"Fotos de "+titulo} className={compacto?"p6-fotos-compactas min-w-0":"p6-controles-foto min-w-0"}>
  <div className="p6-controles-foto-linha">
   {recente&&numero&&<div className="p6-controles-foto-salva">
    <button type="button" aria-haspopup="dialog" onClick={()=>setSelecionada(recente.id)} className="inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-md border border-primary bg-card px-2 py-1 text-sm font-bold text-primary" data-p6-acao="secundaria">
     <ImageIcon size={16} aria-hidden="true"/>Ver foto
    </button>
    <time dateTime={recente.data} className="shrink-0 text-xs font-semibold">{dataBR(recente.data)}</time>
   </div>}
   <button type="button" disabled={!cadastrado||enviando} aria-expanded={adicionando} onClick={()=>setAdicionando(v=>!v)} className="p6-controles-foto-adicionar inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md border border-primary bg-primary px-2 py-1 text-sm font-bold text-primary-foreground disabled:opacity-50" data-p6-acao="incluir">
    <Camera size={16} aria-hidden="true"/>{enviando?'Salvando...':'+ Adicionar foto'}
   </button>
  </div>
  {adicionando&&<div className="mt-2 flex flex-wrap items-end gap-2" aria-label="Anexar foto de controles">
   <label className="text-xs font-semibold">Data da foto <input aria-label="Data da foto" type="date" value={data} disabled={enviando} onChange={e=>setData(e.target.value)} className="ml-1 min-h-9 rounded border bg-background px-1 text-xs"/></label>
   <div ref={el=>{alinharAcoesDireitaP6(el);if(el){el.style.setProperty('width','auto','important');el.style.setProperty('flex','1 1 auto','important')}}} className="ml-auto flex flex-1 justify-end gap-2" data-p6-acoes="linha">
    <button type="button" disabled={enviando} className="min-h-9 rounded border px-2 text-xs font-semibold" onClick={()=>{setAdicionando(false);setErro('')}} data-p6-acao="cancelar">Cancelar</button>
    <button type="button" disabled={enviando||!data} className="min-h-9 rounded border bg-primary px-2 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>arquivoRef.current?.click()} data-p6-acao="secundaria">Escolher arquivo</button>
   </div>
  </div>}
  <input ref={arquivoRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label={"Escolher foto de "+titulo} className="hidden" onChange={e=>{const file=e.currentTarget.files?.[0]||null;e.currentTarget.value='';void enviar(file)}}/>
  {!cadastrado&&!compacto&&<p className="mt-1 text-[10px] text-muted-foreground">É necessário salvar nome e nascimento antes de anexar fotos.</p>}
  {erro&&<p role="alert" className="mt-1 text-[11px] font-bold text-destructive">{erro}</p>}
  {mensagem&&<p role="status" className="mt-1 text-[11px] font-bold text-primary">{mensagem}</p>}
  {fotoAberta&&numero&&<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} fotosAnexadas={fotos} titulo={titulo} tipoFoto={tipo==='glicemia'?'glicemia':undefined} enfermariaLegada={enfermariaLegada} persistente autoAbrir={fotoAberta.id} onFechar={()=>setSelecionada(null)} onExcluirFoto={cadastrado?excluir:undefined} excluindoFoto={Boolean(excluindoId)||enviando}/>}
 </section>
}
