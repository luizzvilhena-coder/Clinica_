'use client'
import {ExamesDocumentosP6} from './exames-documentos-p6'
import {useState,useRef,useEffect} from 'react'
import {HEMOPA_W,HEMOPA_H,HEMOPA_LOGO,HEMOPA_TEXTOS,HEMOPA_RETANGULOS,HEMOPA_CAMPOS,HEMOPA_MARCAS,alterarMarcaHemopa,dataCampoHemopa,formatarDataHemopa} from '@/lib/hemopa-rev3'
import {dadosAutomaticosHemopa,chaveHemopa,gerarHemopaPdf,hospitalHemopa} from '@/lib/hemopa-rev3-pdf'
import {HOSPITAIS_DOCUMENTOS} from '@/lib/hospitais-documentos-p6'
import type {LeitoState} from '@/lib/uti'
import {tamanhoCampoHemopaP6} from '@/lib/hemopa-fonte-p6'
import {ControleZoom} from './controle-zoom'
type Props={s:LeitoState;numero:number;hoje:string;profissional:string;hospital:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>}
const grupos=['Identificação','Histórico e exames','Antecedentes de transfusão','Risco TACO','Fatores de risco TACO','Hemocomponentes','Procedimentos especiais e coleta','Tipo de transfusão','Tipo e médico','Termo de extrema urgência','Consentimento','Consentimento e coleta']
export function HemopaRev3Documento({s,numero,hoje,profissional,hospital,update,confirmarSalvamento}:Props){
 const chave=chaveHemopa(s),[manual,setManual]=useState<Record<string,string>>(()=>s.hemopaRev3P6?.pacienteChave===chave?s.hemopaRev3P6.campos:{})
 const [pagina,setPagina]=useState(0),[zoom,setZoom]=useState(100),[aviso,setAviso]=useState(''),[busy,setBusy]=useState(false),[largura,setLargura]=useState(595)
 const viewport=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=viewport.current;if(!el)return;const medir=()=>setLargura(Math.max(160,el.clientWidth-18));medir();const ro=new ResizeObserver(medir);ro.observe(el);return()=>ro.disconnect()},[])
 const campos={...dadosAutomaticosHemopa(s,numero,hoje,profissional),...manual};campos.hospital=hospitalHemopa(manual.hospitalCnes||'');for(const f of HEMOPA_CAMPOS)if(dataCampoHemopa(f.key))campos[f.key]=formatarDataHemopa(campos[f.key]||'')
 const medida=useRef<CanvasRenderingContext2D|null>(null)
 const medir=(texto:string,bold=false)=>{if(!medida.current)medida.current=document.createElement('canvas').getContext('2d');if(!medida.current)return texto.length*.6;medida.current.font=(bold?'bold ':'')+'100px Arial';return medida.current.measureText(texto).width/100}
 const escala=largura/HEMOPA_W*zoom/100
 const alterar=(k:string,v:string)=>{setManual(prev=>({...prev,[k]:v}));setAviso('')}
 const marcar=(k:string,on:boolean)=>{setManual(prev=>alterarMarcaHemopa(prev,k,on));setAviso('')}
 const salvar=async()=>{
  const registro={pacienteChave:chave,campos:{...manual}}
  setBusy(true);setAviso('')
  try{update(prev=>chaveHemopa(prev)===chave?{...prev,hemopaRev3P6:registro}:prev);const ok=await confirmarSalvamento(prev=>prev.hemopaRev3P6?.pacienteChave===chave&&JSON.stringify(prev.hemopaRev3P6.campos)===JSON.stringify(registro.campos));setAviso(ok?'Rascunho confirmado no banco.':'Rascunho aplicado; confirmação no banco pendente.')}
  catch{setAviso('Não foi possível confirmar o rascunho no banco.')}finally{setBusy(false)}
 }
 const gerar=async()=>{
  if(!campos.hospital){setAviso('Selecione o hospital antes de gerar.');return}
  if(campos.extrema==='sim'&&campos.termoExtrema!=='sim'){setAviso('Confira e preencha o termo específico de extrema urgência. A assinatura continua obrigatória.');return}
  const aba=window.open('','_blank');if(!aba){setAviso('Permita a abertura de uma nova aba para o PDF.');return}
  aba.opener=null;setBusy(true);setAviso('')
  try{const bytes=await gerarHemopaPdf(campos),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));aba.location.href=url;window.setTimeout(()=>URL.revokeObjectURL(url),120000);setAviso('PDF de duas páginas aberto. Confira e colha as assinaturas necessárias.')}
  catch(e){aba.close();setAviso(e instanceof Error?e.message:'Falha na geração do PDF.')}finally{setBusy(false)}
 }
 const input='w-full min-w-0 rounded border bg-background px-2 py-2'
 return <section className="mt-3 min-w-0 space-y-3 rounded border p-3">
 <h3 className="font-bold">HEMOPA — Solicitação de Procedimentos e Produtos Hemoterápicos · rev. 3</h3>
 <p className="text-sm text-muted-foreground">Modelo A4 retrato, duas páginas. Identificação e últimos exames vêm do leito. Confira todos os dados; não há marcações clínicas nem consentimento automáticos. Assinaturas e campos exclusivos da Fundação HEMOPA ficam reservados aos responsáveis.</p>
 <ExamesDocumentosP6 s={s} campos={['hb','ht','plaquetas','tp','ttpa']}/>
 <details open className="p6-documento-modo"><summary>Preencher por campos</summary>
 {grupos.map((grupo,i)=><details key={grupo} open={i===0} className="w-full rounded border p-2"><summary className="cursor-pointer font-semibold">{grupo}</summary><div className="mt-2 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
 {HEMOPA_CAMPOS.filter(f=>f.grupo===grupo).map(f=><label key={f.key} className={'min-w-0 text-sm font-semibold '+(['nome','mae','diagnostico','justificativa','hospital','medico','medicoTermo'].includes(f.key)?'sm:col-span-2':'')}>{f.label}{f.key==='hospital'?<select className={input} value={manual.hospitalCnes||''} onChange={e=>alterar('hospitalCnes',e.target.value)}><option value="">Selecionar hospital</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select>:<input className={input} value={campos[f.key]||''} onChange={e=>alterar(f.key,e.target.value)}/>}</label>)}
 {HEMOPA_MARCAS.filter(m=>m.grupo===grupo).map(m=><label key={m.key} className="flex min-w-0 items-start gap-2 text-sm"><input type="checkbox" checked={campos[m.key]==='sim'} onChange={e=>marcar(m.key,e.target.checked)}/>{m.label}</label>)}
 </div></details>)}
 </details><details className="p6-documento-modo"><summary>Preencher na imagem</summary>
 <div className="flex flex-wrap items-center gap-2"><b>Pré-visualização editável</b>{[0,1].map(p=><button key={p} type="button" aria-pressed={pagina===p} onClick={()=>setPagina(p)} className={'rounded border px-3 py-2 '+(pagina===p?'bg-primary text-primary-foreground':'')}>Página {p+1}</button>)}<div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom do documento"/></div></div>
 <div ref={viewport} className="mx-auto w-full max-w-[760px] max-h-[80vh] overflow-auto rounded border bg-muted p-2">
 <div className="relative bg-white text-black" style={{width:HEMOPA_W*escala,height:HEMOPA_H*escala}}>
 <svg aria-hidden="true" viewBox={'0 0 '+HEMOPA_W+' '+HEMOPA_H} className="pointer-events-none absolute inset-0 size-full" xmlns="http://www.w3.org/2000/svg">
 <image href={HEMOPA_LOGO} x={113.9} y={12.25} width={321.7} height={62.25} preserveAspectRatio="none"/>
 {HEMOPA_RETANGULOS[pagina].map((r,i)=><rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill===undefined?'none':'rgb('+Math.round(r.fill*255)+','+Math.round(r.fill*255)+','+Math.round(r.fill*255)+')'} stroke={r.fill===undefined?'#000':'none'} strokeWidth={.65}/>)}
 {HEMOPA_TEXTOS[pagina].map((t,i)=><text key={i} ref={el=>{if(el)for(const [k,v] of Object.entries({'text-transform':'none','font-family':'Arial,Helvetica,sans-serif','font-size':Math.min(t.size,t.width/Math.max(.01,medir(t.text,t.bold)))+'px','font-weight':t.bold?'700':'400','letter-spacing':'0','word-spacing':'0'}))el.style.setProperty(k,v,'important')}} x={t.x} y={t.y} fontSize={Math.min(t.size,t.width/Math.max(.01,medir(t.text,t.bold)))} fontFamily="Arial,Helvetica,sans-serif" fontWeight={t.bold?700:400} fill="#000">{t.text}</text>)}
 </svg>
 {HEMOPA_CAMPOS.filter(f=>f.page===pagina).map(f=><input key={f.key} aria-label={f.label+' no formulário'} title={f.label} value={campos[f.key]||''} readOnly={f.key==='hospital'} onChange={e=>alterar(f.key,e.target.value)} className="absolute text-black" ref={el=>{if(el)for(const [k,v] of Object.entries({left:f.x*escala+'px',top:f.y*escala+'px',width:f.w*escala+'px',height:f.h*escala+'px','font-size':tamanhoCampoHemopaP6(f,campos[f.key]||'',medir)*escala+'px','text-align':dataCampoHemopa(f.key)?'center':'left','font-family':'Arial,sans-serif','line-height':'1','font-weight':'400','letter-spacing':'0','box-sizing':'border-box','max-height':f.h*escala+'px',padding:'0 1px',margin:'0','min-height':'0','min-width':'0',border:'0','border-radius':'1px',background:'#dbeafe','box-shadow':'inset 0 0 0 1px #93c5fd',color:'#000'}))el.style.setProperty(k,v,'important')}}/>)}
 {HEMOPA_MARCAS.filter(m=>m.page===pagina).map(m=><button key={m.key} type="button" aria-label={m.label+' no formulário'} aria-pressed={campos[m.key]==='sim'} title={m.label} onClick={()=>marcar(m.key,campos[m.key]!=='sim')} className="absolute" ref={el=>{if(el)for(const [k,v] of Object.entries({left:m.x*escala+'px',top:m.y*escala+'px',width:7*escala+'px',height:7*escala+'px','font-size':8*escala+'px','min-height':'0','min-width':'0',padding:'0',margin:'0',border:'0',background:'transparent',color:'#000','line-height':'1'}))el.style.setProperty(k,v,'important')}}>{campos[m.key]==='sim'?'X':''}</button>)}
 </div></div></details>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>void salvar()} className="rounded border px-3 py-2 font-semibold">Salvar rascunho</button><button type="button" disabled={busy||!campos.hospital} onClick={()=>void gerar()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40">Gerar PDF editável</button></div>
 {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}

