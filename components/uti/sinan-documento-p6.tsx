'use client'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {ExamesDocumentosP6} from './exames-documentos-p6'
import {useEffect,useMemo,useRef,useState} from 'react'
import modelos from '@/lib/sinan-modelos-p6.json'
import {CampoSinanP6Editor} from './campo-sinan-p6'
import modeloSivepMalaria from '@/lib/sivep-malaria-modelo-p6.json'
import {FICHAS_SINAN_P6} from '@/lib/catalogo-sinan-p6'
import {chavePacienteSinanP6,dadosSinanP6,type CampoSinanP6,type ModeloSinanP6,type RascunhoSinanP6} from '@/lib/sinan-p6'
import {preencherSinanPdfP6} from '@/lib/sinan-pdf-p6'
import {examesCamposDocumentoP6} from '@/lib/exames-documentos-p6'
import type {LeitoState} from '@/lib/uti'
type Props={camposFixos?:Record<string,string>;onPesquisarCampo?:(key:string)=>void;fichaPersonalizada?:{nome:string;fonte:string;nota?:string};modeloPersonalizado?:ModeloSinanP6;dadosAutomaticos?:Record<string,string>;id:string;s:LeitoState;hoje:string;hospital:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>}
export function SinanDocumentoP6({id,s,hoje,hospital,update,confirmarSalvamento,fichaPersonalizada,modeloPersonalizado,dadosAutomaticos,camposFixos,onPesquisarCampo}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6(id)
 const ficha=fichaPersonalizada?{id,modelo:id,...fichaPersonalizada}:FICHAS_SINAN_P6.find(f=>f.id===id)!,modelo=modeloPersonalizado||(ficha.modelo==='sivep-malaria'?modeloSivepMalaria:(modelos as unknown as Record<string,ModeloSinanP6>)[ficha.modelo]),chave=chavePacienteSinanP6(s)
 const automaticos=useMemo<Record<string,string>>(()=>({
  ...dadosSinanP6(s,hoje,hospital),...examesCamposDocumentoP6(s,modelo.fields),
  agravo:ficha.id.startsWith('sinan-extra-')?ficha.nome:'',...dadosAutomaticos,
 }),[s,hoje,hospital,modelo.fields,ficha.id,ficha.nome,dadosAutomaticos])
 const assinaturaAutomaticos=useMemo(()=>JSON.stringify(automaticos),[automaticos])
 const inicial=s.sinanP6?.[id]?.pacienteChave===chave?s.sinanP6[id]:{pacienteChave:chave,valores:{},extras:[]}
 const [rascunho,setRascunho]=useState<RascunhoSinanP6>(inicial),[pagina,setPagina]=useState(0),[aviso,setAviso]=useState(''),[busy,setBusy]=useState(false),[adicionando,setAdicionando]=useState(false),[selecionado,setSelecionado]=useState('')
 const atual=useRef(rascunho),pendente=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const persistir=()=>{if(!pendente.current)return;pendente.current=false;const registro={...atual.current,valores:{...automaticos,...atual.current.valores,...camposFixos}};atual.current=registro;update(prev=>chavePacienteSinanP6(prev)===chave?{...prev,sinanP6:{...prev.sinanP6,[id]:registro}}:prev)}
 const persistirRef=useRef(persistir);persistirRef.current=persistir
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);persistirRef.current()},[])
 const mudar=(next:RascunhoSinanP6)=>{atual.current=next;pendente.current=true;setRascunho(next);setAviso('');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>persistirRef.current(),1800)}
 const alterar=(key:string,value:string)=>mudar({...atual.current,valores:{...atual.current.valores,[key]:value}})
 const automaticosAnteriores=useRef(automaticos)
 useEffect(()=>{
  const antes=automaticosAnteriores.current;automaticosAnteriores.current=automaticos
  if(!fichaPersonalizada)return
  const alterados=Object.keys(automaticos).filter(k=>antes[k]!==automaticos[k])
  if(alterados.length)mudar({...atual.current,valores:{...atual.current.valores,...Object.fromEntries(alterados.map(k=>[k,automaticos[k]]))}})
 // Mudanças no CID/procedimento selecionado também atualizam o editor do formulário.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[assinaturaAutomaticos])
 const valores:Record<string,string>={...automaticos,...rascunho.valores,...camposFixos}
 const campos=[...modelo.fields,...rascunho.extras],pag=modelo.pages[pagina],campoSelecionado=rascunho.extras.find(f=>f.id===selecionado)
 const revisarCampo=(patch:Partial<CampoSinanP6>)=>mudar({...atual.current,extras:atual.current.extras.map(f=>f.id===selecionado?{...f,...patch,cells:undefined}:f)})
 const gerar=async()=>{
  persistirRef.current();const aba=window.open('','_blank');if(!aba){setAviso('Permita abrir uma nova aba para visualizar o PDF.');return}aba.opener=null;setBusy(true);setAviso('')
  try{const r=await fetch(modelo.pdf,{cache:'force-cache'});if(!r.ok)throw Error('Não foi possível carregar a ficha oficial.');const bytes=await preencherSinanPdfP6(new Uint8Array(await r.arrayBuffer()),modelo,valores,rascunho.extras,escalaFonte),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));aba.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),120000);setAviso(fichaPersonalizada?'PDF editável aberto. Confira os dados antes de imprimir.':'PDF editável aberto. Confira o preenchimento e encaminhe à vigilância pelo fluxo da unidade.')}
  catch(e){aba.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar a ficha.')}finally{setBusy(false)}
 }
 const salvar=async()=>{pendente.current=true;persistirRef.current();setBusy(true);try{const esperado=JSON.stringify(atual.current);const ok=await confirmarSalvamento(prev=>chavePacienteSinanP6(prev)===chave&&JSON.stringify(prev.sinanP6?.[id])===esperado);setAviso(ok?'Rascunho confirmado no prontuário.':'A confirmação no banco está pendente.')}catch(e){setAviso(e instanceof Error?e.message:'Não foi possível confirmar o salvamento.')}finally{setBusy(false)}}
 const input='mt-1 min-w-0 w-full rounded-md border bg-background px-2 py-2 text-sm'
 return <section {...atributosFonte} className="mt-3 min-w-0 space-y-3 rounded-lg border p-3">
  {controleFonte}
  <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-base font-bold">{ficha.nome}</h3><a className="text-xs underline" href={ficha.fonte} target="_blank" rel="noreferrer">Fonte oficial do modelo</a></div>
  {ficha.nota&&<p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-950">{ficha.nota}</p>}
  <p className="text-sm text-muted-foreground">Dados disponíveis no prontuário já vêm preenchidos. Confira identificação, unidade e datas. Campos clínicos sem registro ficam em branco. {!fichaPersonalizada&&'Gerar a ficha não envia a notificação ao sistema de vigilância.'}</p>
  <ExamesDocumentosP6 s={s}/>
  <label className="flex items-center gap-2 text-sm font-semibold">Página do documento<select aria-label="Página dos campos" className="rounded border bg-background p-2" value={pagina} onChange={e=>{setPagina(Number(e.target.value));setSelecionado('')}}>{modelo.pages.map((_,i)=><option key={i} value={i}>{i+1} de {modelo.pages.length}</option>)}</select></label>
  <details open className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Conferir e preencher os campos</summary><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
   {Array.from(new Map(campos.filter(f=>f.page===pagina).map(f=>[f.key,f])).values()).map(f=><div className={'min-w-0 text-sm font-semibold '+(['nome','mae','unidade','endereco'].includes(f.key)?'sm:col-span-2':'')} key={f.key}><span className="mb-1 flex items-center justify-between gap-2">{f.label}{onPesquisarCampo&&['cidPrincipal','cidSecundario','cidAssociado','procedimento','codigoProcedimento'].includes(f.key)&&<button type="button" className="rounded border px-2 py-1 text-xs text-primary" aria-label={'Pesquisar '+f.label} onClick={()=>onPesquisarCampo(f.key)} data-p6-acao="secundaria">Pesquisar</button>}</span><CampoSinanP6Editor modelo={id.replace(/^hospitalar-/,'')} escalaFonte={escalaFonte} campo={f} valor={valores[f.key]||''} onChange={v=>alterar(f.key,v)} onBlur={()=>persistirRef.current()}/></div>)}
  </div></details>
  <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Preencher diretamente na ficha</summary>
   <div className="my-2 flex flex-wrap items-center justify-between gap-2"><label className="text-sm">Página <select className="rounded border bg-background p-2" value={pagina} onChange={e=>{setPagina(Number(e.target.value));setAdicionando(false)}}>{modelo.pages.map((_,i)=><option key={i} value={i}>{i+1} de {modelo.pages.length}</option>)}</select></label><button type="button" className="rounded-md border px-3 py-2 text-sm font-semibold" aria-pressed={adicionando} onClick={()=>setAdicionando(v=>!v)}>{adicionando?'Cancelar inclusão':'Adicionar campo na imagem'}</button></div>
   {adicionando&&<p className="mb-2 text-sm">Toque no espaço em branco onde deseja escrever.</p>}
   <div className="max-h-[75vh] overflow-auto rounded border bg-muted p-2"><div className={'relative mx-auto bg-white '+(adicionando?'cursor-crosshair':'')} style={{width:'100%',minWidth:550,maxWidth:850,aspectRatio:pag.w+'/'+pag.h,containerType:'inline-size'}} onClick={e=>{if(!adicionando)return;const r=e.currentTarget.getBoundingClientRect(),x=Math.min(pag.w-135,Math.max(0,(e.clientX-r.left)/r.width*pag.w)),y=Math.min(pag.h-20,Math.max(0,(e.clientY-r.top)/r.height*pag.h)),key='extra-'+crypto.randomUUID();mudar({...atual.current,extras:[...atual.current.extras,{id:key,key,label:'Campo adicional',page:pagina,x,y,w:130,h:14}]});setSelecionado(key);setAdicionando(false)}}>
    <img src={pag.imagem} alt={'Ficha oficial '+ficha.nome+' — página '+(pagina+1)} className="pointer-events-none block h-full w-full" draggable={false}/>
    {campos.filter(f=>f.page===pagina).map(f=><CampoSinanP6Editor modelo={id.replace(/^hospitalar-/,'')} escalaFonte={escalaFonte} key={f.id} campo={f} pagina={pag} valor={valores[f.key]||''} onSelect={()=>setSelecionado(f.id)} onChange={v=>alterar(f.key,v)} onBlur={()=>persistirRef.current()}/>)}
   </div></div>
   {campoSelecionado&&<div className="mt-2 flex flex-wrap items-end gap-2 rounded-md border p-2" data-p6-acoes="campo"><label className="min-w-0 flex-1 text-sm">Rótulo<input className={input} value={campoSelecionado.label} onChange={e=>revisarCampo({label:e.target.value})}/></label><label className="text-sm">Formato<select className={input} aria-label="Formato do campo adicional" value={(campoSelecionado.comb||0)>1?'numeros':'texto'} onChange={e=>revisarCampo({comb:e.target.value==='numeros'?8:undefined,numeric:e.target.value==='numeros'})}><option value="texto">Texto livre</option><option value="numeros">Número / data em quadrinhos</option></select></label>{(campoSelecionado.comb||0)>1&&<label className="w-24 text-xs">Quadrinhos<input className={input} aria-label="Quantidade de quadrinhos" type="number" min={2} max={30} value={campoSelecionado.comb} onChange={e=>revisarCampo({comb:Math.max(2,Math.min(30,Number(e.target.value)||2))})}/></label>}{(['x','y','w','h'] as const).map(k=><label key={k} className="w-20 text-xs">{{x:'Horizontal',y:'Vertical',w:'Largura',h:'Altura'}[k]}<input type="number" className={input} min={k==='w'||k==='h'?5:0} max={k==='x'||k==='w'?pag.w:pag.h} value={Math.round(campoSelecionado[k])} onChange={e=>revisarCampo({[k]:Math.max(k==='w'||k==='h'?5:0,Number(e.target.value))})}/></label>)}<button type="button" className="ml-auto rounded border px-3 py-2 text-sm" onClick={()=>{mudar({...atual.current,extras:atual.current.extras.filter(f=>f.id!==selecionado)});setSelecionado('')}} data-p6-acao="perigo">Excluir campo</button></div>}
  </details>
  <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={busy} onClick={()=>void gerar()} className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="documento">Gerar PDF editável</button><button type="button" disabled={busy} onClick={()=>void salvar()} className="rounded-md border px-3 py-2 font-semibold disabled:opacity-50" data-p6-acao="principal">Salvar rascunho</button></div>
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
