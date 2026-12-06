'use client'
import {useEffect,useRef,useState} from 'react'
import modelos from '@/lib/documentos-adicionados-p6.json'
import {preencherDocumentoAdicionadoP6} from '@/lib/pdf-documentos-adicionados-p6'
import {alterarValorDocumentoP6,dadosDocumentoAdicionadoP6,type DocumentoAdicionadoIdP6} from '@/lib/documentos-adicionados-p6'
import {dadosSinanP6,chavePacienteSinanP6} from '@/lib/sinan-p6'
import type {LeitoState} from '@/lib/uti'
type Campo={name:string;label:string;kind:string;options:string[];maxLength:number|null;x:number;y:number;w:number;h:number;page:number}
type Pagina={w:number;h:number;imagem:string}
function CampoDocumento({f,valor,alterar,persistir,pagina}:{f:Campo;valor:string;alterar:(nome:string,v:string)=>void;persistir:()=>void;pagina?:Pagina}){
 const marcado=f.kind==='check'||f.kind==='radio'
 const aplicar=(el:HTMLElement|null)=>{if(!el||!pagina)return;const css:Record<string,string>={position:'absolute',left:100*f.x/pagina.w+'%',top:100*f.y/pagina.h+'%',width:100*f.w/pagina.w+'%',height:100*f.h/pagina.h+'%',padding:marcado?'0':'0 1px',margin:'0',border:'0',background:'#dbeafe',color:'#000','font-family':'Arial, sans-serif','font-size':Math.min(10,f.h*.8)/pagina.w*100+'cqw','line-height':'1','min-width':'0','max-width':'none','min-height':'0','max-height':'none','border-radius':'0','box-shadow':'inset 0 0 0 .5px #60a5fa','box-sizing':'border-box','text-transform':'none','text-align':marcado?'center':'left','appearance':'auto'};for(const[k,v]of Object.entries(css))el.style.setProperty(k,v,'important')}
 const nome=f.label+(pagina?' na ficha':''),comum='min-w-0 w-full rounded-md border bg-background px-2 py-2 text-sm font-normal',mudar=(v:string)=>{alterar(f.name,v);persistir()}
 if(marcado)return <button ref={aplicar} type="button" role="checkbox" aria-label={nome} aria-checked={!!valor} title={f.label} className={pagina?'absolute':'flex min-h-11 w-full items-center gap-2 rounded-md border bg-background px-3 py-2 text-left text-sm'} onClick={()=>mudar(valor?'':f.options[0]||'Yes')}>{pagina?(valor?'X':''):<><span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-primary bg-primary/10 font-bold">{valor?'X':''}</span>{f.label}</>}</button>
 if(f.kind==='select')return <select ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} onChange={e=>mudar(e.target.value)}><option value="">Selecionar</option>{f.options.filter(v=>v.trim()&&!/^Selecione/i.test(v)).map(v=><option key={v} value={v}>{v}</option>)}</select>
 if(f.h>=24)return <textarea ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} maxLength={f.maxLength||undefined} onChange={e=>alterar(f.name,e.target.value)} onBlur={persistir}/>
 return <input ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} maxLength={f.maxLength||undefined} onChange={e=>alterar(f.name,e.target.value)} onBlur={persistir}/>
}
export function DocumentosAdicionadosP6({id,s,numero,setor,hoje,hospital,profissional,update,confirmarSalvamento}:{id:DocumentoAdicionadoIdP6;s:LeitoState;numero:number;setor:string;hoje:string;hospital:string;profissional:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(fn:(s:LeitoState)=>boolean)=>Promise<boolean>}){
 const m=modelos[id],chave=chavePacienteSinanP6(s),key='documento-'+id
 const defaults=dadosDocumentoAdicionadoP6(id,s,numero,setor,profissional,dadosSinanP6(s,hoje,hospital))
 const salvo=s.sinanP6?.[key],inicial={...defaults,...(salvo?.pacienteChave===chave?salvo.valores:{})}
 const [valores,setValores]=useState<Record<string,string>>(inicial),[aviso,setAviso]=useState(''),[ocupado,setOcupado]=useState(false)
 const atual=useRef(valores),pendente=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const persistir=()=>{if(!pendente.current)return;pendente.current=false;const registro={pacienteChave:chave,valores:{...atual.current},extras:[]};update(prev=>chavePacienteSinanP6(prev)===chave?{...prev,sinanP6:{...prev.sinanP6,[key]:registro}}:prev)}
 const persistirRef=useRef(persistir);persistirRef.current=persistir
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);persistirRef.current()},[])
 const alterar=(nome:string,v:string)=>{atual.current=alterarValorDocumentoP6(atual.current,nome,v);setValores(atual.current);pendente.current=true;setAviso('');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>persistirRef.current(),1800)}
 const salvar=async()=>{pendente.current=true;persistirRef.current();setOcupado(true);try{const esperado=JSON.stringify(atual.current),ok=await confirmarSalvamento(prev=>chavePacienteSinanP6(prev)===chave&&JSON.stringify(prev.sinanP6?.[key]?.valores)===esperado);setAviso(ok?'Documento salvo no prontuário.':'A confirmação do salvamento está pendente.')}catch(e){setAviso(e instanceof Error?e.message:'Não foi possível confirmar o salvamento.')}finally{setOcupado(false)}}
 const gerar=async()=>{pendente.current=true;persistirRef.current();const aba=window.open('','_blank');if(!aba){setAviso('Permita abrir uma nova aba para visualizar o PDF.');return}aba.opener=null;setOcupado(true);try{const r=await fetch(m.pdf);if(!r.ok)throw Error('Não foi possível carregar o documento.');const bytes=await preencherDocumentoAdicionadoP6(new Uint8Array(await r.arrayBuffer()),id,atual.current),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));aba.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),120000);setAviso('PDF editável aberto. Confira o preenchimento antes de imprimir.')}catch(e){aba.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o documento.')}finally{setOcupado(false)}}
 const campo=(f:Campo,pagina?:Pagina)=><CampoDocumento key={f.name} f={f} valor={valores[f.name]||''} alterar={alterar} persistir={()=>persistirRef.current()} pagina={pagina}/>
 const marcacoes=m.fields.filter(f=>f.kind==='check'||f.kind==='radio')
 return <section className="mt-3 min-w-0 space-y-3 rounded-lg border p-3">
  <h3 className="text-base font-bold">{m.nome}</h3>
  <p className="text-sm text-muted-foreground">Os dados disponíveis do paciente já vêm preenchidos. Clique nos campos azuis da ficha para escrever, selecionar ou marcar.</p>
  <fieldset className="rounded-md border p-3"><legend className="px-1 text-sm font-bold">{id==='parenteral'?'Via e formulação':'Esquema da PEP'}</legend><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{marcacoes.map(f=>campo(f))}</div></fieldset>
  <div className="max-h-[75vh] overflow-auto rounded-md border bg-muted p-2" aria-label="Preencher diretamente no documento"><div className="relative mx-auto bg-white" style={{width:'100%',minWidth:id==='parenteral'?840:650,maxWidth:id==='parenteral'?1050:850,aspectRatio:m.pages[0].w+'/'+m.pages[0].h,containerType:'inline-size'}}>
   <img src={m.pages[0].imagem} alt={m.nome+' — ficha preenchível'} className="pointer-events-none block h-full w-full" draggable={false}/>
   {m.fields.map(f=>campo(f,m.pages[0]))}
  </div></div>
  <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Conferir e preencher todos os campos em lista</summary><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{m.fields.filter(f=>f.kind!=='check'&&f.kind!=='radio').map(f=><div key={f.name} className="min-w-0 text-sm font-semibold"><span className="mb-1 block">{f.label}</span>{campo(f)}</div>)}</div></details>
  <div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={ocupado} className="rounded border px-3 py-2 font-semibold" onClick={()=>void salvar()}>Salvar documento</button><button type="button" disabled={ocupado} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void gerar()}>Gerar PDF editável</button></div>{aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
