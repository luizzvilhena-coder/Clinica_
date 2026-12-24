'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {ExamesDocumentosP6} from './exames-documentos-p6'
import {useState,useRef,useEffect,useId} from 'react'
import {HEMOPA_W,HEMOPA_H,HEMOPA_IMAGENS,HEMOPA_CAMPOS,HEMOPA_MARCAS,alterarMarcaHemopa,dataCampoHemopa,type CampoHemopa} from '@/lib/hemopa-rev3'
import {camposHemopaP6,chaveHemopa,gerarHemopaPdf,identificacaoPendenteHemopaP6,avisosCamposHemopaP6,carregarMedidorHemopaP6} from '@/lib/hemopa-rev3-pdf'
import type {LeitoState} from '@/lib/uti'
import {layoutCampoHemopaP6} from '@/lib/hemopa-fonte-p6'
import {ControleZoom} from './controle-zoom'
type Props={s:LeitoState;numero:number;setor?:string;hoje:string;profissional:string;hospital:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>}
const grupos=[...new Set([...HEMOPA_CAMPOS.map(f=>f.grupo),...HEMOPA_MARCAS.map(m=>m.grupo)])]
function CampoNaImagem({escalaFonte,campo,valor,escala,medir,onChange}:{escalaFonte:number;campo:CampoHemopa;valor:string;escala:number;medir:(t:string)=>number;onChange:(v:string)=>void}){
 const [editando,setEditando]=useState(false)
 const seguro=(t:string)=>{try{return medir(t)}catch{return Infinity}}
 const layout=layoutCampoHemopaP6(campo,valor,seguro,escalaFonte),Input=campo.multi?'textarea':'input'
 const fonteEdicao=layoutCampoHemopaP6(campo,valor,seguro).size*escalaFonte
 return <div data-hemopa-campo={campo.key} className="absolute" style={{left:campo.x*escala,top:campo.y*escala,width:campo.w*escala,height:campo.h*escala}}>
 {!editando&&<svg aria-hidden="true" viewBox={'0 0 '+campo.w+' '+campo.h} className="pointer-events-none absolute inset-0 size-full" style={{overflow:'hidden'}}>{layout.linhas.map((linha,i)=><text key={i} x={1} y={layout.baseline+i*layout.entrelinhas} ref={el=>{if(el)for(const [k,v] of Object.entries({'font-family':'Arial,Helvetica,sans-serif','font-size':layout.size+'px','font-weight':'400','text-transform':'none','letter-spacing':'0',fill:'#000'}))el.style.setProperty(k,v,'important')}}>{linha}</text>)}</svg>}
 <Input aria-label={campo.label+' no formulário'} title={campo.label} value={valor} aria-invalid={layout.excede||undefined} onFocus={()=>setEditando(true)} onBlur={()=>setEditando(false)} onChange={e=>onChange(e.target.value)}
 ref={(el:HTMLInputElement|HTMLTextAreaElement|null)=>{if(el)for(const [k,v] of Object.entries({position:'absolute',inset:'0',width:'100%',height:'100%','font-size':fonteEdicao*escala+'px','font-family':'Arial,Helvetica,sans-serif','line-height':fonteEdicao*1.1*escala+'px','font-weight':'400','text-transform':'none','letter-spacing':'0','box-sizing':'border-box','max-height':'none',padding:(Math.max(0,layout.baseline-layout.size*.8)*escala)+'px '+escala+'px 0',margin:'0','min-height':'0','min-width':'0',border:'0','border-radius':'0',background:editando?'#dbeafe':'transparent','box-shadow':'inset 0 0 0 1px '+(layout.excede?'#dc2626':'#93c5fd'),color:editando?'#000':'transparent','caret-color':'#000',resize:'none',overflow:'hidden'}))el.style.setProperty(k,v,'important')}}/>
 </div>
}
export function HemopaRev3Documento({s,numero,setor='',hoje,profissional,hospital,update,confirmarSalvamento}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('hemopaRev3')
 const chave=chaveHemopa(s),identidade=[setor,numero,chave].join('|')
 const lerManual=()=>s.hemopaRev3P6?.pacienteChave===chave?s.hemopaRev3P6.campos:{}
 const [rascunho,setRascunho]=useState(()=>({identidade,campos:lerManual()}))
 const manual=rascunho.identidade===identidade?rascunho.campos:lerManual(),atual=useRef(identidade);atual.current=identidade
 const [pagina,setPagina]=useState(0),[zoom,setZoom]=useState(100),[aviso,setAviso]=useState(''),[busy,setBusy]=useState(false),[largura,setLargura]=useState(595)
 const [medir,setMedir]=useState<((t:string)=>number)|null>(null),viewport=useRef<HTMLDivElement>(null)
 useEffect(()=>{atual.current=identidade;return()=>{atual.current=''}},[])
 useEffect(()=>{let ativa=true;void carregarMedidorHemopaP6().then(m=>{if(ativa)setMedir(()=>m)});return()=>{ativa=false}},[])
 useEffect(()=>{setRascunho({identidade,campos:lerManual()});setAviso('');setBusy(false);setPagina(0)},[identidade])
 useEffect(()=>{const el=viewport.current;if(!el)return;const medir=()=>setLargura(Math.max(160,el.clientWidth-18));medir();const ro=new ResizeObserver(medir);ro.observe(el);return()=>ro.disconnect()},[])
 const campos=camposHemopaP6(s,numero,hoje,profissional,hospital,setor,manual)
 const identificacaoAvisoId=useId(),identificacaoPendente=identificacaoPendenteHemopaP6(campos)
 const problemas=medir?avisosCamposHemopaP6(campos,medir,escalaFonte):[]
 const escala=largura/HEMOPA_W*zoom/100
 const alterar=(key:string,valor:string)=>{setRascunho(prev=>({identidade,campos:{...(prev.identidade===identidade?prev.campos:lerManual()),[key]:valor}}));setAviso('')}
 const marcar=(key:string,on:boolean)=>{setRascunho(prev=>({identidade,campos:alterarMarcaHemopa(prev.identidade===identidade?prev.campos:lerManual(),key,on)}));setAviso('')}
 const salvar=async()=>{
  const registro={pacienteChave:chave,campos:{...manual}},origem=identidade
  setBusy(true);setAviso('')
  try{
   update(prev=>chaveHemopa(prev)===chave?{...prev,hemopaRev3P6:registro}:prev)
   const ok=await confirmarSalvamento(prev=>chaveHemopa(prev)===chave&&prev.hemopaRev3P6?.pacienteChave===chave&&JSON.stringify(prev.hemopaRev3P6.campos)===JSON.stringify(registro.campos))
   if(atual.current===origem)setAviso(ok?'Rascunho confirmado no banco.':'Rascunho aplicado; confirmação no banco pendente.')
  }catch{if(atual.current===origem)setAviso('Não foi possível confirmar o rascunho no banco.')}finally{if(atual.current===origem)setBusy(false)}
 }
 const gerar=async()=>{
  if(problemas.length){setAviso('Revise os campos indicados antes de gerar.');return}
  const origem=identidade,aba=window.open('','_blank');if(!aba){setAviso('Permita a abertura de uma nova aba para o PDF.');return}
  aba.opener=null;setBusy(true);setAviso('')
  try{
   const bytes=await gerarHemopaPdf(campos,undefined,escalaFonte)
   if(atual.current!==origem){aba.close();return}
   const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));aba.location.href=url;window.setTimeout(()=>URL.revokeObjectURL(url),120000);setAviso(identificacaoPendente.length?'PDF aberto com identificação incompleta. Confira os campos sinalizados antes de usar.':'PDF de duas páginas aberto. Confira os dados e colha as assinaturas necessárias.')
  }catch(e){aba.close();if(atual.current===origem)setAviso(e instanceof Error?e.message:'Falha na geração do PDF.')}finally{if(atual.current===origem)setBusy(false)}
 }
 const input='w-full min-w-0 rounded border bg-background px-2 py-2'
 return <section {...atributosFonte} className="mt-3 min-w-0 space-y-3 rounded border p-3">
  {controleFonte}
 <h3 className="font-bold">HEMOPA — solicitação hemoterápica (Rev. 3)</h3>
 <p className="text-sm text-muted-foreground">Impresso anexado: Formulário de requisição de sangue — FORM AT 10, duas páginas. Confira a identificação e os últimos exames do leito. Decisões clínicas, termos, consentimento e assinaturas ficam para preenchimento manual.</p>
 <ExamesDocumentosP6 s={s} campos={['hb','ht','plaquetas','tp','ttpa']}/>
 <details open className="p6-documento-modo"><summary>Preencher por campos</summary>
 {grupos.map((grupo,i)=><details key={grupo} open={i===0} className="w-full rounded border p-2"><summary className="cursor-pointer font-semibold">{grupo}</summary><div className="mt-2 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
 {HEMOPA_CAMPOS.filter(f=>f.grupo===grupo).map(f=><label key={f.key} className={'min-w-0 text-sm font-semibold '+(['nome','mae','diagnostico','justificativa','hospital','medico','medicoTermo','medicoIncompativel'].includes(f.key)?'sm:col-span-2':'')}>{f.label}{dataCampoHemopa(f.key)?<DataDocumentoP6 rotulo={f.label} valor={campos[f.key]||''} onChange={v=>alterar(f.key,v)}/>:f.multi?<textarea aria-label={f.label} rows={2} className={input} value={campos[f.key]||''} onChange={e=>alterar(f.key,e.target.value)}/>:<input aria-label={f.label} className={input} value={campos[f.key]||''} onChange={e=>alterar(f.key,e.target.value)}/>}</label>)}
 {HEMOPA_MARCAS.filter(m=>m.grupo===grupo).map(m=><label key={m.key} className="flex min-w-0 items-start gap-2 text-sm"><input type="checkbox" checked={campos[m.key]==='sim'} onChange={e=>marcar(m.key,e.target.checked)}/>{m.label}</label>)}
 </div></details>)}
 </details><details className="p6-documento-modo"><summary>Preencher na imagem</summary>
 <div className="flex flex-wrap items-center gap-2"><b>Pré-visualização editável</b>{[0,1].map(p=><button key={p} type="button" aria-pressed={pagina===p} onClick={()=>setPagina(p)} className={'rounded border px-3 py-2 '+(pagina===p?'bg-primary text-primary-foreground':'')}>Página {p+1}</button>)}<div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom do documento"/></div></div>
 <div ref={viewport} className="mx-auto w-full max-w-[760px] max-h-[80vh] overflow-auto rounded border bg-muted p-2">
 <div className="relative bg-white text-black" style={{width:HEMOPA_W*escala,height:HEMOPA_H*escala}}>
 <img src={HEMOPA_IMAGENS[pagina]} alt={'Impresso original — página '+(pagina+1)} draggable={false} className="pointer-events-none absolute inset-0 size-full"/>
 {medir&&HEMOPA_CAMPOS.filter(f=>f.page===pagina).map(f=>dataCampoHemopa(f.key)?
  <DataDocumentoP6 key={f.key} rotulo={f.label+' no formulário'} valor={campos[f.key]||''} onChange={v=>alterar(f.key,v)}
   folha={{modelo:'hemopa',chave:f.key,campo:f,escala,fonte:Math.min(10,f.h*.8)*escalaFonte,blocos:f.partes?.map(p=>({...f,...p}))}}/>
  :<CampoNaImagem escalaFonte={escalaFonte} key={f.key} campo={f} valor={campos[f.key]||''} escala={escala} medir={medir} onChange={v=>alterar(f.key,v)}/>)}
 {HEMOPA_MARCAS.filter(m=>m.page===pagina).map(m=><button key={m.key} type="button" aria-label={m.label+' no formulário'} aria-pressed={campos[m.key]==='sim'} title={m.label} onClick={()=>marcar(m.key,campos[m.key]!=='sim')} className="absolute" ref={el=>{if(el)for(const [k,v] of Object.entries({left:m.x*escala+'px',top:m.y*escala+'px',width:4*escala+'px',height:5*escala+'px','font-size':6*escala+'px','min-height':'0','min-width':'0',padding:'0',margin:'0',border:'0',background:'transparent',color:'#000','line-height':'1','font-weight':'400'}))el.style.setProperty(k,v,'important')}}>{campos[m.key]==='sim'?'X':''}</button>)}
 </div></div></details>
 {identificacaoPendente.length>0&&<p id={identificacaoAvisoId} role="status" className="rounded border border-amber-500 bg-amber-50 p-2 text-sm text-amber-950"><strong>Identificação pendente: {identificacaoPendente.join(' e ')}.</strong> Preencha e confira antes de usar o PDF. O sexo deve ser confirmado nesta ficha; o valor inicial do prontuário não é copiado. Se a identificação não estiver disponível, siga o protocolo do serviço.</p>}
 {problemas.length>0&&<div role="alert" className="text-sm text-red-700">{problemas.map(p=><p key={p}>{p}</p>)}<p>O conteúdo foi mantido. A geração fica bloqueada até a revisão.</p></div>}
 <div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" aria-describedby={identificacaoPendente.length?identificacaoAvisoId:undefined} disabled={busy||!medir||problemas.length>0} onClick={()=>void gerar()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" data-p6-acao="documento">Gerar PDF editável</button><button type="button" disabled={busy} onClick={()=>void salvar()} className="rounded border px-3 py-2 font-semibold" data-p6-acao="principal">Salvar rascunho</button></div>
 {aviso&&<p role="status" className="text-sm whitespace-pre-line">{aviso}</p>}
 </section>
}
