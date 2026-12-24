'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {dataPhmP6} from '@/lib/data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {ExamesDocumentosP6} from './exames-documentos-p6'
import {useEffect,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {CAMPOS_PHM,MARCAS_PHM} from '@/lib/phm-campos'
import {carregarPdfPhm,chavePacientePhm,dadosAutomaticosPhm} from '@/lib/phm-pdf'
import {ControleZoom} from './controle-zoom'
import './phm-documento.css'

type Props={s:LeitoState;numero:number;hoje:string;profissional:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;onClose:()=>void;dadosBase?:Record<string,string>;camposIniciais?:Record<string,string>;exigirRevisao?:boolean}
const familias:Record<string,string>={montserrat:'PhmMontserrat',lexend:'PhmLexend','roboto-mono':'PhmRobotoMono'}
const fonteCampo=(nome:string)=>familias[nome.replace(/-(regular|bold)$/,'')]

export function PhmDocumento({s,numero,hoje,profissional,update,onClose,dadosBase,camposIniciais,exigirRevisao=false}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('phm')
 const chave=chavePacientePhm(s)
 const [manual,setManual]=useState<Record<string,string>>(()=>camposIniciais|| (s.phmP6?.pacienteChave===chave?s.phmP6.campos:{}))
 const [revisado,setRevisado]=useState(false)
 const [aviso,setAviso]=useState(''),[gerando,setGerando]=useState(false)
 const [pagina,setPagina]=useState(0),[zoom,setZoom]=useState(100),[agora,setAgora]=useState(()=>new Date())
 const [fontesProntas,setFontesProntas]=useState(false)
 useEffect(()=>{const id=window.setInterval(()=>setAgora(new Date()),30_000);return()=>window.clearInterval(id)},[])
 useEffect(()=>{let ativo=true;document.fonts.ready.then(()=>{if(ativo)setFontesProntas(true)});return()=>{ativo=false}},[])
 const campos={...(dadosBase||dadosAutomaticosPhm(s,numero,hoje,profissional,agora)),...manual}
 if(!campos.caraterResumo)campos.caraterResumo=[['naoUrgente','NÃO URG'],['urgente','URG'],['extrema','EXT URG'],['programadaUrgente','PROG URG'],['programadaEletiva','PROG ELET']].filter(([k])=>campos[k]==='sim').map(([,v])=>v).join(' / ')
 const lista=[...new Map(CAMPOS_PHM.map(f=>[f.key,f])).values()],escala=zoom/100
 const salvar=(rascunho=manual)=>{update(prev=>chavePacientePhm(prev)===chave?{...prev,phmP6:{pacienteChave:chave,campos:{...rascunho}}}:prev);setAviso('Rascunho atualizado no prontuário.')}
 const alterar=(k:string,v:string)=>{setRevisado(false);setManual(p=>({...p,[k]:v}));setAviso('')}
 const gerar=async()=>{
  if(exigirRevisao&&!revisado){setAviso('Confira os campos e confirme a revisão da requisição antes de gerar.');return}
  const visualizacao=window.open('','_blank')
  if(!visualizacao){setAviso('Permita abrir uma nova aba para visualizar o documento.');return}
  visualizacao.opener=null
  setGerando(true);setAviso('')
  try{
   const pedido={...(dadosBase||dadosAutomaticosPhm(s,numero,hoje,profissional)),...manual}
   const bytes=await carregarPdfPhm(pedido,escalaFonte)
   const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}))
   visualizacao.location.href=url
   window.setTimeout(()=>URL.revokeObjectURL(url),60_000)
   const rascunho={...manual,...(pedido.hora?{hora:pedido.hora}:{})};setManual(rascunho);salvar(rascunho)
   setAviso('Documento aberto em nova aba. Imprima ou salve somente se precisar.')
  }catch(e){visualizacao.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o PDF.')}
  finally{setGerando(false)}
 }
 const tamanhoCampo=(f:typeof CAMPOS_PHM[number],texto:string)=>{
  const base=f.size
  if(f.multi||!texto||!fontesProntas)return base
  const contexto=document.createElement('canvas').getContext('2d')
  if(!contexto)return base
  contexto.font=`${f.font.endsWith('-bold')?'700':'400'} 100px ${fonteCampo(f.font)}`
  return Math.max(3,Math.min(base,(f.w-2)*100/Math.max(1,contexto.measureText(texto.toLocaleUpperCase('pt-BR')).width)))
 }
 return <div {...atributosFonte} className="mt-3 rounded-lg border border-primary/30 p-3">
  {controleFonte}
  <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">PHM — solicitação de procedimentos e produtos hemoterápicos</h3><button data-p6-x type="button" onClick={onClose} aria-label="Fechar PHM" className="p6-fechar-clinico" data-p6-acao="fechar">×</button></div>
  <p className="mt-1 text-sm text-muted-foreground">{dadosBase?'Confira a identificação e a prescrição na área de conferência. Os demais dados e marcações dependem de preenchimento e revisão manual.':'Dados do paciente, data e hora aparecem automaticamente. Edite nos campos acima ou diretamente no documento. As duas páginas ficam sincronizadas.'}</p>
  <ExamesDocumentosP6 s={s} campos={['hb','ht','plaquetas','tp','ttpa']}/>
  <div className="mt-3 grid min-w-0 gap-3 grid-cols-1">
   <details open className="p6-documento-modo"><summary>Preencher por campos</summary><div className="min-w-0">
    <details open className="rounded-md border bg-background p-2"><summary className="cursor-pointer text-sm font-semibold">Dados do pedido</summary><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
     {lista.map(f=><label key={f.key} className={'flex min-w-0 flex-col gap-1 text-sm font-semibold '+(f.multi?'sm:col-span-2':'')}>{f.label}{dataPhmP6(f.key)?<DataDocumentoP6 rotulo={f.label} valor={campos[f.key]||''} onChange={v=>alterar(f.key,v)}/>:f.multi?<textarea className="rounded-md border bg-background px-2 py-2 text-base" rows={3} value={campos[f.key]||''} onChange={e=>alterar(f.key,e.target.value)}/>:<input className="w-full min-w-0 rounded-md border bg-background px-2 py-2 text-base" value={campos[f.key]||''} onChange={e=>alterar(f.key,e.target.value)}/>}</label>)}
    </div></details>
    <details className="mt-2 rounded-md border bg-background p-2"><summary className="cursor-pointer text-sm font-semibold">Marcações do pedido</summary><div className="mt-2 grid gap-2 text-sm">{MARCAS_PHM.map(m=><label key={m.key} className="flex items-center gap-2"><input type="checkbox" checked={campos[m.key]==='sim'} onChange={e=>alterar(m.key,e.target.checked?'sim':'')}/>{m.label}</label>)}</div></details>
   </div></details>
   <details className="p6-documento-modo"><summary>Preencher na imagem</summary><section className="min-w-0 space-y-2" aria-label="Documento original editável">
    <div className="flex flex-wrap items-center gap-2"><b className="text-sm">Documento original — clique nos campos para editar</b><div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom do documento"/></div></div>
    <nav className="flex gap-2" aria-label="Páginas do formulário">{[0,1].map(p=><button key={p} type="button" aria-pressed={pagina===p} className={'rounded-md border px-3 py-1.5 text-sm '+(pagina===p?'bg-primary text-primary-foreground':'')} onClick={()=>setPagina(p)}>Página {p+1}</button>)}</nav>
    <div className="max-h-[80vh] overflow-auto rounded border bg-muted p-2">
     <div className="p6-phm-documento relative shrink-0 bg-white text-black shadow" style={{width:842*escala,height:595*escala}}>
      <img src={'/modelos/phm-original-'+(pagina+1)+'.png'} alt={'PHM — modelo original, página '+(pagina+1)} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none"/>
      {CAMPOS_PHM.filter(f=>f.page===pagina).map(f=>{
       const Controle=f.multi?'textarea':'input',texto=campos[f.key]||'',pontos=tamanhoCampo(f,texto)*escalaFonte
       if(dataPhmP6(f.key))return <DataDocumentoP6 key={f.key} rotulo={f.label+' no documento'} valor={texto} onChange={v=>alterar(f.key,v)} folha={{modelo:'phm',chave:f.key,campo:f,escala,fonte:f.size*escalaFonte}}/>
       return <Controle key={f.key+'_'+f.page} aria-label={f.label+' no documento'} title={f.label} value={texto} onChange={e=>alterar(f.key,e.target.value)} className="p6-phm-campo" ref={(el:HTMLInputElement|HTMLTextAreaElement|null)=>{if(el)for(const [k,v] of Object.entries({left:f.x*escala+'px',top:f.y*escala+'px',width:f.w*escala+'px',height:f.h*escala+'px','font-family':fonteCampo(f.font),'font-size':pontos*escala+'px','font-weight':f.font.endsWith('-bold')?'700':'400',color:'#'+f.color.toString(16).padStart(6,'0'),padding:'0 '+escala+'px','min-height':'0','min-width':'0','max-height':'none','max-width':'none','box-sizing':'border-box','line-height':f.multi?'1.2':'1','border-radius':'0',margin:'0',resize:'none',overflow:'hidden'}))el.style.setProperty(k,v,'important')}}/>
      })}
      {pagina===0&&MARCAS_PHM.map(m=><input key={m.key} type="checkbox" aria-label={m.label+' no documento'} title={m.label} checked={campos[m.key]==='sim'} onChange={e=>alterar(m.key,e.target.checked?'sim':'')} className="p6-phm-marcacao" ref={el=>{if(el)for(const [k,v] of Object.entries({left:(m.x+1.5)*escala+'px',top:(m.y+1.5)*escala+'px',width:(m.w-3)*escala+'px',height:(m.h-3)*escala+'px','min-height':'0','min-width':'0','max-height':'none','max-width':'none','box-sizing':'border-box',padding:'0',margin:'0'}))el.style.setProperty(k,v,'important')}}/>)}
     </div>
    </div>
    <p className="text-xs text-muted-foreground">O PDF mantém as duas páginas do modelo original e continua editável.</p>
   </section></details>
  </div>
  {exigirRevisao&&<label className="mt-3 flex items-start gap-2 text-sm font-semibold"><input type="checkbox" checked={revisado} onChange={e=>setRevisado(e.target.checked)}/>Conferi quantidades, unidades, identificação e campos da requisição PHM e confirmo a emissão do PDF.</label>}
  <div className="mt-3 flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" disabled={gerando||(exigirRevisao&&!revisado)} className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>void gerar()} data-p6-acao="documento">{gerando?'Gerando…':'Gerar PDF editável'}</button><button type="button" onClick={()=>salvar()} className="rounded-md border px-4 py-2 text-sm font-bold" data-p6-acao="principal">Salvar rascunho</button></div>
  {aviso&&<p role="status" className="mt-2 text-xs">{aviso}</p>}
 </div>
}
