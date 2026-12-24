'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {dataAdicionalP6,lerDataDocumentoP6} from '@/lib/data-documento-p6'
import {fonteFichaP6} from '@/lib/fonte-ficha-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {useEffect,useRef,useState} from 'react'
import modelos from '@/lib/documentos-adicionados-p6.json'
import {preencherDocumentoAdicionadoP6} from '@/lib/pdf-documentos-adicionados-p6'
import {alterarValorDocumentoP6,dadosDocumentoAdicionadoP6,type DocumentoAdicionadoIdP6} from '@/lib/documentos-adicionados-p6'
import {dadosSinanP6,chavePacienteSinanP6} from '@/lib/sinan-p6'
import {PADROES_PARENTERAL_P6,PENDENCIAS_PADRAO_PARENTERAL_P6,aplicarPadraoParenteralP6,type ComposicaoParenteralP6} from '@/lib/padroes-parenteral-p6'
import {KABIVEN_1026,ROTULO_KABIVEN,campoFixoKabivenP6} from '@/lib/kabiven-1026-p6'
import {AporteParenteralP6} from './aporte-parenteral-p6'
import {alterarFichaPinottiP6,aplicarPadraoPinottiP6,recuperarFichaPinottiP6} from '@/lib/parenteral-pinotti-p6'
import {resumoFichaNptP6} from '@/lib/resumo-ficha-npt-p6'
import type {LeitoState} from '@/lib/uti'
import {hospitalDocumento} from '@/lib/hospitais-documentos-p6'
type Campo={name:string;label:string;kind:string;options:string[];maxLength:number|null;x:number;y:number;w:number;h:number;page:number}
type Pagina={w:number;h:number;imagem:string}
function CampoDocumento({escalaFonte,f,valor,alterar,persistir,pagina,somenteLeitura=false}:{escalaFonte:number;f:Campo;valor:string;alterar:(nome:string,v:string)=>void;persistir:()=>void;pagina?:Pagina;somenteLeitura?:boolean}){
 const marcado=f.kind==='check'||f.kind==='radio'
 const aplicar=(el:HTMLElement|null)=>{if(!el||!pagina)return;const css:Record<string,string>={position:'absolute',left:100*f.x/pagina.w+'%',top:100*f.y/pagina.h+'%',width:100*f.w/pagina.w+'%',height:100*f.h/pagina.h+'%',padding:marcado?'0':'0 1px',margin:'0',border:'0',background:'#dbeafe',color:'#000','font-family':'Arial, sans-serif','font-size':fonteFichaP6(f.h,escalaFonte,somenteLeitura&&f.name==='referenciaPadrao'?8.5:10)/pagina.w*100+'cqw','line-height':'1','min-width':'0','max-width':'none','min-height':'0','max-height':'none','border-radius':'0','box-shadow':'inset 0 0 0 .5px #60a5fa','box-sizing':'border-box','text-transform':'none','text-align':marcado?'center':'left','appearance':'auto'};for(const[k,v]of Object.entries(css))el.style.setProperty(k,v,'important')}
 const nome=f.label+(pagina?' na ficha':''),comum='min-w-0 w-full rounded-md border bg-background px-2 py-2 text-sm font-normal',mudar=(v:string)=>{alterar(f.name,v);persistir()}
 if(marcado)return <button ref={aplicar} type="button" disabled={somenteLeitura} role="checkbox" aria-label={nome} aria-checked={!!valor} title={f.label} className={pagina?'absolute':'flex min-h-11 w-full items-center gap-2 rounded-md border bg-background px-3 py-2 text-left text-sm'} onClick={()=>mudar(valor?'':f.options[0]||'Yes')}>{pagina?(valor?'X':''):<><span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-primary bg-primary/10 font-bold">{valor?'X':''}</span>{f.label}</>}</button>
 if(f.kind==='select')return <select ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} onChange={e=>mudar(e.target.value)}><option value="">Selecionar</option>{f.options.filter(v=>v.trim()&&!/^Selecione/i.test(v)).map(v=><option key={v} value={v}>{v}</option>)}</select>
 if(f.h>=24)return <textarea readOnly={somenteLeitura} ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} maxLength={f.maxLength||undefined} onChange={e=>alterar(f.name,e.target.value)} onBlur={persistir}/>
 return <input readOnly={somenteLeitura} ref={aplicar} aria-label={nome} title={f.label} className={comum} value={valor} maxLength={f.maxLength||undefined} onChange={e=>alterar(f.name,e.target.value)} onBlur={persistir}/>
}
function DocumentoAdicionadoModeloP6({id,s,numero,setor,hoje,hospital,profissional,update,confirmarSalvamento}:{id:DocumentoAdicionadoIdP6;s:LeitoState;numero:number;setor:string;hoje:string;hospital:string;profissional:string;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(fn:(s:LeitoState)=>boolean)=>Promise<boolean>}){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6(id)
 const pinotti=id==='parenteralPinotti',parenteral=id!=='pep',m=modelos[id],chave=chavePacienteSinanP6(s),key=pinotti?'documento-parenteral':id==='parenteral'?'documento-parenteral-hm':'documento-pep'
 const defaults=dadosDocumentoAdicionadoP6(id,s,numero,setor,profissional,dadosSinanP6(s,hoje,hospital))
 const salvo=s.sinanP6?.[key],antigo=id==='parenteral'?s.sinanP6?.['documento-parenteral']:undefined,comuns=antigo?.pacienteChave===chave&&antigo.valores.padraoParenteral!==KABIVEN_1026.id?Object.fromEntries(['nome','leito','idade','peso','prescritor','data','viaCentral','viaPeriferica','gotejamento','observacaoFarmaceutica'].filter(k=>antigo.valores[k]!==undefined).map(k=>[k,antigo.valores[k]])):{}
 const recuperado={...defaults,...comuns,...(salvo?.pacienteChave===chave?salvo.valores:{})},inicial=pinotti?recuperarFichaPinottiP6(recuperado):recuperado
 const [valores,setValores]=useState<Record<string,string>>(inicial),[aviso,setAviso]=useState(''),[ocupado,setOcupado]=useState(false)
 const atual=useRef(valores),pendente=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const persistir=()=>{if(!pendente.current)return;pendente.current=false;const registro={pacienteChave:chave,valores:{...atual.current},extras:[]};update(prev=>chavePacienteSinanP6(prev)===chave?{...prev,sinanP6:{...prev.sinanP6,[key]:registro}}:prev)}
 const persistirRef=useRef(persistir);persistirRef.current=persistir
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);persistirRef.current()},[])
 const mudar=(proximo:Record<string,string>)=>{atual.current=proximo;setValores(proximo);pendente.current=true;setAviso('');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>persistirRef.current(),1800)}
 const alterar=(nome:string,v:string)=>mudar(pinotti?alterarFichaPinottiP6(atual.current,nome,v):alterarValorDocumentoP6(atual.current,nome,v))
 const kabiven=parenteral&&valores.padraoParenteral===KABIVEN_1026.id
 const aplicarPadrao=(padrao:ComposicaoParenteralP6|'')=>{
  if(padrao===KABIVEN_1026.id&&atual.current.viaPeriferica){setAviso('Confira a via de infusão. A Kabiven 1026 mL exige via central.');return}
  mudar(pinotti?aplicarPadraoPinottiP6(atual.current,padrao):aplicarPadraoParenteralP6(atual.current,padrao,m.fields.map(f=>f.name)))
  persistirRef.current()
 }
 const salvar=async()=>{pendente.current=true;persistirRef.current();setOcupado(true);try{const esperado=JSON.stringify(atual.current),ok=await confirmarSalvamento(prev=>chavePacienteSinanP6(prev)===chave&&JSON.stringify(prev.sinanP6?.[key]?.valores)===esperado);setAviso(ok?'Documento salvo no prontuário.':'A confirmação do salvamento está pendente.')}catch(e){setAviso(e instanceof Error?e.message:'Não foi possível confirmar o salvamento.')}finally{setOcupado(false)}}
 const gerar=async()=>{pendente.current=true;persistirRef.current();const aba=window.open('','_blank');if(!aba){setAviso('Permita abrir uma nova aba para visualizar o PDF.');return}aba.opener=null;setOcupado(true);try{const r=await fetch(m.pdf);if(!r.ok)throw Error('Não foi possível carregar o documento.');const bytes=await preencherDocumentoAdicionadoP6(new Uint8Array(await r.arrayBuffer()),id,atual.current,escalaFonte),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));aba.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),120000);setAviso('PDF editável aberto. Confira o preenchimento antes de imprimir.')}catch(e){aba.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o documento.')}finally{setOcupado(false)}}
 const ficha=parenteral?resumoFichaNptP6(valores,pinotti):null
 const partes=['dataDia','dataMes','dataAno']
 const campo=(f:Campo,pagina?:Pagina)=>{
  const separada=id==='parenteral'&&partes.includes(f.name)
  if(separada&&f.name!=='dataDia')return null
  if(separada||dataAdicionalP6(f.name)){
   const valor=separada?partes.map(k=>valores[k]||'').join('/'):valores[f.name]||''
   const blocos=separada?partes.map(k=>m.fields.find(c=>c.name===k)!):undefined
   return <DataDocumentoP6 key={f.name} rotulo={(separada?'Data':f.label)+(pagina?' na ficha':'')} valor={valor}
    onChange={v=>{
     if(!separada){alterar(f.name,v);return}
     const {partes:[dataDia,dataMes,dataAno]}=lerDataDocumentoP6(v)
     mudar({...atual.current,dataDia,dataMes,dataAno})
    }} onBlur={()=>persistirRef.current()}
    folha={pagina?{modelo:id,chave:f.name,campo:f,pagina,blocos,fonte:fonteFichaP6(f.h,escalaFonte)}:undefined}/>
  }
  return <CampoDocumento escalaFonte={escalaFonte} key={f.name} f={f} valor={ficha?.automaticos[f.name]??valores[f.name]??''} alterar={alterar} persistir={()=>persistirRef.current()} pagina={pagina} somenteLeitura={kabiven&&campoFixoKabivenP6(f.name)||pinotti&&['calorias','proteinas'].includes(f.name)}/>
 }
 const marcacoes=m.fields.filter(f=>(f.kind==='check'||f.kind==='radio')&&(!pinotti||f.name.startsWith('via')))
 return <section {...atributosFonte} className="mt-3 min-w-0 space-y-3 rounded-lg border p-3">
  {controleFonte}
  <h3 className="text-base font-bold">{m.nome}</h3>
  <p className="text-sm text-muted-foreground">Os dados disponíveis do paciente já vêm preenchidos. Clique nos campos azuis da ficha para escrever, selecionar ou marcar.</p>
  {parenteral&&<div className="space-y-2 rounded-md border p-3">
   <label className="block text-sm font-bold">Padrão da composição
    <select aria-label="Padrão da composição" className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 font-normal" value={valores.padraoParenteral||''} onChange={e=>aplicarPadrao(e.target.value as ComposicaoParenteralP6|'')}>
     <option value="">Selecionar padrão</option>
     {PADROES_PARENTERAL_P6.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}
     <option value={KABIVEN_1026.id} disabled={!!valores.viaPeriferica}>{ROTULO_KABIVEN}</option>
     <option value="individual">Individual / edição livre</option>
    </select>
   </label>
   {kabiven?<p className="text-sm">Bolsa industrializada. A composição é fixa e as linhas de manipulação ficam em branco.</p>:<>
    <p className="text-sm text-muted-foreground">{pinotti?'O padrão preenche as duas etapas conforme a tabela do Mário Pinotti. Os volumes aparecem na coluna Individual para conferência. Editar um componente passa a composição para Individual.':'Escolher outro padrão substitui a composição das duas etapas pelos valores da tabela anterior. Os campos continuam editáveis. O volume de cada etapa e o total são calculados a partir dos componentes. Confira os valores e informe a velocidade e o número de bolsas.'}</p>
    <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha">{PADROES_PARENTERAL_P6.some(p=>p.id===valores.padraoParenteral)&&<button type="button" className="rounded border px-3 py-2 text-sm font-semibold" onClick={()=>aplicarPadrao(valores.padraoParenteral as ComposicaoParenteralP6)} data-p6-acao="secundaria">Reaplicar padrão</button>}</div>
   </>}
  </div>}
  <fieldset className="rounded-md border p-3"><legend className="px-1 text-sm font-bold">{parenteral?'Via de infusão':'Esquema da PEP'}</legend><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{marcacoes.map(f=>campo(f))}</div></fieldset>
  <div className="max-h-[75vh] overflow-auto rounded-md border bg-muted p-2" aria-label="Preencher diretamente no documento"><div className="relative mx-auto bg-white" style={{width:'100%',minWidth:650,maxWidth:850,aspectRatio:m.pages[0].w+'/'+m.pages[0].h,containerType:'inline-size'}}>
   <img src={m.pages[0].imagem} alt={m.nome+' — ficha preenchível'} className="pointer-events-none block h-full w-full" draggable={false}/>
   {ficha?.linhas.map(({texto,x,y,w,tamanho})=><span key={y} className="absolute whitespace-nowrap text-black normal-case" style={{left:100*x/m.pages[0].w+'%',top:100*y/m.pages[0].h+'%',width:100*w/m.pages[0].w+'%',fontFamily:'Arial, sans-serif',fontSize:100*Math.min(tamanho*escalaFonte,11,w/Math.max(1,texto.length*.52))/m.pages[0].w+'cqw',lineHeight:1.15}}>{texto}</span>)}
   {m.fields.map(f=>campo(f,m.pages[0]))}
  </div></div>
  {parenteral&&<label className="block text-sm font-semibold">Velocidade de infusão (mL/h)<input aria-label="Velocidade de infusão (mL/h)" inputMode="decimal" className="ml-2 w-28 rounded-md border bg-background px-2 py-2" value={valores.gotejamento||''} onChange={e=>alterar('gotejamento',e.target.value)} onBlur={()=>persistirRef.current()}/></label>}
  {ficha&&<div className="space-y-3">
   {pinotti&&<p className="text-sm">Os campos Calorias e Proteínas da ficha mostram {valores.gotejamento?.trim()?'a estimativa em 24 h, limitada ao volume preparado.':kabiven?'o total da bolsa. Informe a velocidade para calcular 24 h.':'o total das etapas preenchidas. Informe a velocidade para calcular 24 h.'}</p>}
   <AporteParenteralP6 valores={ficha.calculo} campos={ficha.campos} alterar={alterar} persistir={()=>persistirRef.current()}/>
  </div>}
  {id==='parenteral'&&!kabiven&&<aside role="note" aria-label="Referência do modelo anterior" className="space-y-2 rounded-md border-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-950"><h4 className="font-bold">Referência para conferência — modelo anterior</h4><p className="rounded-md border border-amber-500 bg-amber-100 p-2 font-bold">AS APRESENTAÇÕES NÃO SÃO AS MESMAS. Os valores abaixo servem como referência da tabela antiga e não representam uma dose equivalente no novo formulário.</p><ul className="list-disc space-y-2 pl-5">{PENDENCIAS_PADRAO_PARENTERAL_P6.map(t=><li key={t}>{t}</li>)}</ul><p>Confira o produto disponível, a composição, a concentração e a unidade antes de preencher as linhas do novo modelo.</p><a href="/modelos/medicos/parenteral.pdf" target="_blank" rel="noreferrer" className="inline-block rounded border border-amber-600 px-3 py-2 font-semibold underline">Fonte: abrir tabela do modelo anterior</a></aside>}
  <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Conferir e preencher todos os campos em lista</summary><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{m.fields.filter(f=>!partes.slice(1).includes(f.name)&&f.kind!=='check'&&f.kind!=='radio'&&(!kabiven||!campoFixoKabivenP6(f.name))).map(f=><div key={f.name} className="min-w-0 text-sm font-semibold"><span className="mb-1 block">{f.name==='dataDia'?'Data':f.label}</span>{campo(f)}</div>)}</div></details>
  <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={ocupado} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void gerar()} data-p6-acao="documento">Gerar PDF editável</button><button type="button" disabled={ocupado} className="rounded border px-3 py-2 font-semibold" onClick={()=>void salvar()} data-p6-acao="principal">Salvar documento</button></div>{aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}

export function DocumentosAdicionadosP6(props:Parameters<typeof DocumentoAdicionadoModeloP6>[0]){
 const unidade=hospitalDocumento(props.hospital)
 // O modelo de NPT é sempre o escolhido em Documentos, mesmo em outra unidade.
 return <DocumentoAdicionadoModeloP6 key={props.id+':'+(unidade?.cnes||'')} {...props}/>
}
