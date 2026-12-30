'use client'
import {CulturasGuamaP6,ExamesAutomaticosP6} from '../exames-automaticos-p6'
import {InclusaoRegistroP6} from '../inclusao-registro-p6'
import {selecaoVigenteResumoLabP6,iniciarSelecaoResumoLabP6,alterarSelecaoResumoLabP6,estadoSelecaoResumoLabP6,chaveExtraResumoLabP6,mesmaSelecaoResumoLabP6,type SelecaoResumoLabP6} from '@/lib/selecao-resumo-laboratorio-p6'
import {FaixaCartoesP6} from '../faixa-cartoes-p6'
import {LaboratorioManualRapidoP6} from '../laboratorio-manual-rapido-p6'
import { Clock } from 'lucide-react'
import { useEffect,useMemo,useRef,useState } from 'react'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {juntarColetaRevisadaP6} from '@/lib/importacao-laboratorio-local-p6'
import {ConferenciaLaboratorioP6} from '../conferencia-laboratorio-p6'
import {lerLaboratorioComIAP6} from '@/lib/laboratorio-ia-cliente-p6'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {aplicarAliasesLaboratorioP6,catalogoCadastroP6,canonicoCadastroP6,chaveCadastroP6} from '@/lib/dicionario-clinico-p6'
import {linhasHistoricoLabP6,grupoColunaLabP6,excluirLinhaLabP6,lerBlocoLabGasoP6,temResultadosLabGasoP6,datasLabGasoValidasP6,salvarLabGasoP6,labGasoSalvoP6,textoResumoLabGasoP6,type BlocoLabGasoP6} from '@/lib/laboratorio-gasometria-p6'
import { currentLab, LAB_FIELDS, previousLab, type LabSnapshot } from '@/lib/lab-history'
import { formatarTextoImportado } from '@/lib/formatar-texto-importado'
import { hbBaixa, CULTURAS, PATOGENOS, type LeitoState, type ColetaCulturaP6, type Cultura } from '@/lib/uti'
import { AutoCompleteInput, Checkbox, Field, Grid, Result, Section, SelectInput, TextArea, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

type LabKey = 'plaquetas' | 'magnesio' | 'tp' | 'ttpa' | 'inr' | 'tgo' | 'tgp' | 'ureia' | 'sodio' | 'potassio'

const LABS: { k: LabKey; label: string }[] = [
  { k: 'plaquetas', label: 'Plaquetas' },
  { k: 'magnesio', label: 'Magnésio' },
  { k: 'tp', label: 'TP' },
  { k: 'ttpa', label: 'TTPA' },
  { k: 'inr', label: 'INR' },
  { k: 'tgo', label: 'TGO' },
  { k: 'tgp', label: 'TGP' },
  { k: 'ureia', label: 'Ureia' },
  { k: 'sodio', label: 'Sódio' },
  { k: 'potassio', label: 'Potássio' },
]

const GASO: { k: keyof LeitoState['gaso']; label: string }[] = [
  { k: 'ph', label: 'pH' },
  { k: 'pco2', label: 'pCO2' },
  { k: 'po2', label: 'pO2' },
  { k: 'hco3', label: 'HCO3' },
  { k: 'be', label: 'BE' },
]

const TC: { k: keyof LeitoState['tc']; label: string }[] = [
  { k: 'cranio', label: 'Crânio' },
  { k: 'torax', label: 'Tórax' },
  { k: 'abdomen', label: 'Abdômen' },
]
const dataBR=(data?:string)=>data?/^\d{4}-\d{2}-\d{2}$/.test(data)?data.split('-').reverse().join('/'):data:'Sem data'

export function Laboratorio({ s, set, update, confirmarSalvamento, hoje, numero, hospital, setor='UTI', parte='tudo' }: SectionProps & {parte?:'tudo'|'separado'|'culturas'}) {
  const [mostrarHistorico,setMostrarHistorico] = useState(true)
  const [selecao,setSelecao]=useState<SelecaoResumoLabP6|null>(null)
  const [salvando,setSalvando]=useState(false)
  const [lendo,setLendo]=useState(false)
  const identidade=JSON.stringify([hospital,identidadeCondutas(numero||0,setor,s)]),contexto=useRef(identidade),requisicao=useRef(0),leitura=useRef<AbortController|null>(null)
  contexto.current=identidade
  useEffect(()=>{requisicao.current++;leitura.current?.abort();setLendo(false);setBlocosImportados([]);setSelecao(null);return()=>{requisicao.current++;leitura.current?.abort()}},[identidade])
  const [aviso,setAviso]=useState('')
  const [blocosImportados,setBlocosImportados]=useState<(BlocoLabGasoP6&{resultado:string})[]>([])
  const dicionario=useDicionarioClinicoP6(parte!=='culturas')
  const [cadastroLab,setCadastroLab]=useState<{termo:string;nome:string;ocupado:boolean;erro:string}|null>(null)
  const [detalhesResumo,setDetalhesResumo]=useState(true)
  const [culturaSelecionada,setCulturaSelecionada] = useState<string>('')
  const [culturaAberta,setCulturaAberta] = useState(false)
  const [coletaAtiva,setColetaAtiva] = useState<string>('principal')
  const [culturaPersonalizada,setCulturaPersonalizada] = useState('')
  const valores=currentLab(s)
  const historico=s.labHistory||[]
  const selecaoVigente=useMemo(()=>selecaoVigenteResumoLabP6(s.labHistory||[],s.laboratorioSelecaoResumoP6),[s.labHistory,s.laboratorioSelecaoResumoP6])
  const linhas=useMemo(()=>linhasHistoricoLabP6(s.labHistory||[]),[s.labHistory])
  const colunas=LAB_FIELDS.filter(([key])=>valores[key]||linhas.some(({item})=>item.values[key]))
    .sort(([a],[b])=>grupoColunaLabP6(a)-grupoColunaLabP6(b))
  const classeColuna=(i:number)=>i>0&&grupoColunaLabP6(colunas[i-1][0])!==grupoColunaLabP6(colunas[i][0])
    ?'border-l border-primary/25 pl-4 pr-2 py-1 whitespace-nowrap':'px-2 py-1 whitespace-nowrap'
  const temOutros=Boolean(valores.outrosExames?.length||linhas.some(({item})=>item.values.outrosExames?.length))
  const temObservacoes=linhas.some(({item})=>item.values.observacaoHemograma)
  const totaisSelecao=linhas.reduce((s,{item})=>{const e=selecao?estadoSelecaoResumoLabP6(selecao,item):{total:0,marcados:0};return {total:s.total+e.total,marcados:s.marcados+e.marcados}},{total:0,marcados:0})
  // Registros antigos guardavam o mesmo texto salvo no campo de importação.
  // Mostrar apenas rascunhos novos sem alterar o histórico clínico persistido.
  const textoImportacao=historico.some(item=>item.text?.trim()&&item.text.trim()===s.outrosLaboratorios?.trim())?'':s.outrosLaboratorios||''
  const culturasEmUso=Object.keys(s.culturas||{}).filter(tipo=>{const grupo=s.culturas?.[tipo];return grupo?.on||Boolean(grupo?.data||grupo?.detalhe||grupo?.coletas?.length||grupo?.resultados?.length)})
  const outrasEmUso=(s.outrasCulturas||[]).filter(item=>item.texto.trim()).map(item=>item.texto.trim())
  const confirmar=async(confere:(dados:LeitoState)=>boolean,mensagem:string)=>{
    setSalvando(true);setAviso('SALVANDO NO BANCO...')
    let salvo=false
    try{salvo=Boolean(await confirmarSalvamento?.(confere))}catch{salvo=false}finally{setSalvando(false)}
    if(contexto.current!==identidade)return false
    setAviso(salvo?mensagem:'AINDA NÃO SALVO NO BANCO. CONFIRA A CONEXÃO E TENTE NOVAMENTE.')
    return salvo
  }
  const confirmarSelecao=async(nova:SelecaoResumoLabP6|null)=>{
    if(salvando)return
    update(st=>({...st,laboratorioSelecaoResumoP6:nova}))
    const ok=await confirmar(dados=>mesmaSelecaoResumoLabP6(dados.laboratorioSelecaoResumoP6,nova),nova?'SELEÇÃO DO RESUMO SALVA NO BANCO':'RESUMO AUTOMÁTICO RESTAURADO')
    if(ok)setSelecao(null)
  }
  const caixaSelecao=(item:LabSnapshot,campo?:string,rotulo='coleta')=>{
    if(!selecao)return null
    const e=estadoSelecaoResumoLabP6(selecao,item,campo)
    return <input type="checkbox" className="mr-1 shrink-0" disabled={salvando||!e.total} aria-label={'Selecionar '+rotulo+' de '+dataBR(item.date)+(item.horaColeta?' às '+item.horaColeta:'')} aria-checked={e.parcial?'mixed':e.todos} checked={e.todos} ref={el=>{if(el)el.indeterminate=e.parcial}} onChange={evento=>{const ativo=evento.target.checked;setSelecao(atual=>atual?alterarSelecaoResumoLabP6(atual,item,ativo,campo):atual)}}/>
  }
  const ano=Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Belem'}).format(new Date()))
  const paraRevisao=(b:BlocoLabGasoP6)=>({...b,text:textoResumoLabGasoP6(b,detalhesResumo),resultado:textoResumoLabGasoP6(b,detalhesResumo,'revisao')})
  const revisao=useRef<HTMLDivElement>(null)
  const coletaReunida=juntarColetaRevisadaP6(blocosImportados)
  const separarImportacao=async()=>{
    leitura.current?.abort()
    const controller=new AbortController();leitura.current=controller
    const pedido=++requisicao.current,paciente=identidade
    setLendo(true);setAviso('Lendo nomes, resultados e datas de coleta no próprio app...')
    try{
      const {blocos}=await lerLaboratorioComIAP6(textoImportacao,controller.signal,dicionario.aliases)
      if(pedido!==requisicao.current||paciente!==contexto.current)return
      setBlocosImportados(blocos.map(paraRevisao))
      setAviso((blocos.some(b=>!b.date)?'Informe as datas de coleta não identificadas. ':'')+'Confira os resultados antes de salvar.')
    }catch(e){if(pedido===requisicao.current&&!controller.signal.aborted)setAviso(e instanceof Error?e.message:'Falha na leitura. O texto original foi preservado.')}
    finally{if(pedido===requisicao.current)setLendo(false)}
  }
  const editarBloco=(id:string,patch:{date?:string;horaColeta?:string;resultado?:string})=>setBlocosImportados(v=>v.map(b=>{
    if(b.id!==id)return b
    const parsed=patch.resultado!==undefined?lerBlocoLabGasoP6(aplicarAliasesLaboratorioP6(patch.resultado,dicionario.aliases),ano,true):undefined
    const novo={...b,...parsed,...patch,date:patch.date??b.date,pendencias:b.pendencias,horaColeta:patch.horaColeta??b.horaColeta}
    const final={...novo,gasometrias:novo.gasometrias?.map(g=>({...g,data:novo.date,horaColeta:novo.horaColeta}))}
    return {...final,text:textoResumoLabGasoP6(final,detalhesResumo)}
  }))
  const salvarBloco=async(bloco:BlocoLabGasoP6)=>{
    if(salvando)return
    if(!datasLabGasoValidasP6(bloco)){setAviso('Confira a data da coleta.');return}
    if(!temResultadosLabGasoP6(bloco)){setAviso('Nenhum resultado reconhecido. Confira o texto.');return}
    update(p=>contexto.current===identidade&&identidadeCondutas(numero||0,setor,p)===identidadeCondutas(numero||0,setor,s)?salvarLabGasoP6(p,[bloco]):p)
    try{
      const ok=await confirmar(dados=>labGasoSalvoP6(dados,bloco),'COLETA DE '+bloco.date.split('-').reverse().join('/')+' SALVA NO BANCO')
      if(ok){setBlocosImportados(v=>v.filter(x=>x.id!==bloco.id));if(blocosImportados.length===1&&!bloco.id.startsWith('dg-'))set({outrosLaboratorios:''})}
    }catch{setSalvando(false);setAviso('Falha ao confirmar no banco. A revisão foi preservada.')}
  }
  const salvarTodosBlocos=async()=>{
    if(salvando||!blocosImportados.length)return
    if(blocosImportados.some(b=>!datasLabGasoValidasP6(b)||!temResultadosLabGasoP6(b))){setAviso('Confira as datas e os resultados antes de salvar.');return}
    update(p=>contexto.current===identidade&&identidadeCondutas(numero||0,setor,p)===identidadeCondutas(numero||0,setor,s)?salvarLabGasoP6(p,blocosImportados):p)
    try{const ok=await confirmar(dados=>blocosImportados.every(b=>labGasoSalvoP6(dados,b)),'COLETAS SALVAS NO BANCO');if(ok){setBlocosImportados([]);set({outrosLaboratorios:''})}}catch{setSalvando(false);setAviso('Falha ao confirmar no banco. A revisão foi preservada.')}
  }
  const resumirLaboratorio=()=>void separarImportacao()
  const cadastrarLab=async()=>{
    const c=cadastroLab;if(!c||c.ocupado)return
    const nome=canonicoCadastroP6('LABORATORIO',c.nome)
    if(!nome||!chaveCadastroP6(c.termo)){setCadastroLab({...c,erro:'Informe apenas o nome do exame, sem resultados, datas ou dados do paciente.'});return}
    setCadastroLab({...c,ocupado:true,erro:''})
    try{
      const alias=await dicionario.cadastrar('LABORATORIO',c.termo,nome)
      // Corrige só nomes nos blocos em revisão, preservando datas e edições.
      setBlocosImportados(bs=>bs.map(b=>{
        const values={...b.values,outrosExames:[] as NonNullable<typeof b.values.outrosExames>}
        for(const item of b.values.outrosExames||[]){
          const nome=aplicarAliasesLaboratorioP6(item.nome,[alias])
          if(nome===item.nome){values.outrosExames.push(item);continue}
          const parsed=lerBlocoLabGasoP6(nome+': '+item.valor,ano).values
          // Uma associação não pode substituir outro resultado já registrado.
          if(Object.keys(parsed).some(k=>k!=='outrosExames'&&k in values)){values.outrosExames.push({...item,nome});continue}
          const extras=values.outrosExames
          Object.assign(values,parsed)
          values.outrosExames=[...extras,...(parsed.outrosExames||[])]
        }
        const {outrosExames,...restante}=values
        const novo={...b,values:outrosExames.length?values:restante}
        return paraRevisao(novo)
      }))
      setCadastroLab(null);setAviso('Nome cadastrado. Confira os resultados e confirme a coleta.')
    }catch(e){setCadastroLab({...c,ocupado:false,erro:e instanceof Error?e.message:'Falha no cadastro.'})}
  }

  const PainelCulturas = parte === 'culturas' ? 'div' : 'details'
  return (
    <Section index={3} title={parte==='culturas'?'Culturas':'Laboratório e Culturas'}>
      {parte!=='culturas'&&<ExamesAutomaticosP6 s={s} numero={numero} setor={setor} hospital={hospital} tipo="laboratorio"/>}
            <PainelCulturas data-p6-lab-compacto data-p6-frame={parte==='culturas'?'none':undefined} className={'order-2 rounded-lg border border-teal-500/40 bg-teal-500/10 p-3 '+(parte==='separado'?'hidden':'')}>
        {parte!=='culturas'&&<summary className="cursor-pointer text-base font-extrabold">Culturas <span className="ml-2 text-sm font-medium text-muted-foreground">{[...culturasEmUso,...outrasEmUso].join(' · ')||'Não informado'}</span></summary>}
        <div className="mt-1 space-y-3">
          {parte!=='separado'&&<CulturasGuamaP6 s={s} numero={numero} setor={setor} hospital={hospital}/>}
          <InclusaoRegistroP6 rotulo="Adicionar cultura"  desabilitado={!culturaSelecionada||(culturaSelecionada==='outra'&&!culturaPersonalizada.trim())||salvando} onAdicionar={()=>{
              const tipo=culturaSelecionada==='outra'?culturaPersonalizada.trim():culturaSelecionada;
              const id=crypto.randomUUID();
              update(st=>{const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};const nova:ColetaCulturaP6={id,on:true,detalhe:'',data:'',sensibilidade:''};return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:[...(anterior.coletas||[]),nova]}}}});
              setCulturaSelecionada(tipo);setColetaAtiva(id);setCulturaAberta(true);setAviso('Cultura adicionada. Preencha e salve o registro.');
            }}>
            <label className="flex min-w-0 flex-col text-xs font-semibold">Qual cultura?
              <select aria-label="Selecionar tipo de cultura" value={culturaSelecionada} onChange={e=>{setCulturaSelecionada(e.target.value);setCulturaAberta(false)}} className="mt-1 w-full min-w-0 rounded border bg-background px-2 text-xs">
                <option value="">Selecione...</option>{CULTURAS.map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}<option value="outra">Outra cultura</option>{culturaSelecionada&&culturaSelecionada!=='outra'&&!CULTURAS.some(tipo=>tipo===culturaSelecionada)&&<option value={culturaSelecionada}>{culturaSelecionada}</option>}
              </select>
            </label>
          </InclusaoRegistroP6>
          {culturaSelecionada==='outra'&&<Field label="Nome da cultura"><TextInput value={culturaPersonalizada} onChange={setCulturaPersonalizada} placeholder="Ex.: cultura de líquido pleural"/></Field>}
          {(culturasEmUso.length>0||outrasEmUso.length>0)&&<FaixaCartoesP6 tipo="culturas" rotulo="Culturas registradas">
          {culturasEmUso.map(tipo=>{
            const grupo=s.culturas[tipo] as Cultura;
            const principalAtiva=grupo.on||Boolean(grupo.data||grupo.detalhe||grupo.solicitacao);
            const coletas=[...(principalAtiva?[{...grupo,id:'principal'}]:[]),...(grupo.coletas||[])];
            return <div key={tipo} className="p6-cultura-cartao space-y-1.5 rounded-md border border-border bg-background p-2">
              <strong className="text-sm">{tipo}</strong>
              {coletas.map((c,i)=><div key={c.id} className="p6-cultura-registro flex items-center gap-2 rounded border bg-card p-2 text-xs">
                <div className="flex-1"><b>{coletas.length>1?`Registro ${i+1} · `:''}{c.data?dataBR(c.data):c.solicitacao?'Solicitada em '+dataBR(c.solicitacao):''}{'hora' in c&&c.hora?' · '+c.hora:''}{'material' in c&&c.material?' · '+c.material:''}{'amostra' in c&&c.amostra?' · '+c.amostra:''}</b> · {c.pendente?(c.detalhe==='Amostra pendente'&&!c.data?'AMOSTRA PENDENTE':'RESULTADO PENDENTE'):<>{c.detalhe?.trim()||'Patógeno não informado'}{c.sensibilidade?.trim()?' · '+c.sensibilidade:''}</>}</div>
                <div className="p6-acoes-registro" data-p6-acoes="linha">
                <button type="button" className="p6-acao-excluir rounded border border-red-500/40 px-2 py-1" onClick={()=>{
                  if(!window.confirm('Excluir somente este registro de '+tipo+'?'))return;
                  update(st=>{const atual=st.culturas[tipo];if(!atual)return st;if(c.id==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...atual,on:false,detalhe:'',data:'',sensibilidade:'',pendente:false}}};return {...st,culturas:{...st.culturas,[tipo]:{...atual,coletas:(atual.coletas||[]).filter(item=>item.id!==c.id)}}}});
                  setCulturaAberta(false);
                }} data-p6-acao="perigo">Excluir</button>
                <button type="button" className="p6-acao-azul rounded border px-2 py-1 font-semibold" onClick={()=>{setCulturaSelecionada(tipo);setColetaAtiva(c.id);setCulturaAberta(true)}} data-p6-acao="editar">Editar</button>
                </div>
              </div>)}
              {(grupo.resultados||[]).map(item=><div key={item.id} className="rounded border bg-card p-2 text-xs"><b>Registro anterior</b> · {dataBR(item.coletaData||item.resultadoData)} · {item.detalhe||'Patógeno não informado'}{item.sensibilidade?' · '+item.sensibilidade:''}</div>)}
            </div>
          })}
          {(s.outrasCulturas||[]).filter(item=>item.texto.trim()).map((item,j)=><div key={j} className="p6-cultura-cartao rounded-md border bg-background p-2 text-xs"><b>Outra cultura registrada</b> · {dataBR(item.data)} · {item.texto}</div>)}
          </FaixaCartoesP6>}
          {culturaSelecionada&&culturaAberta&&(()=>{
            const tipo=culturaSelecionada;
            const grupo=s.culturas[tipo]||{on:false,detalhe:'',data:''};
            const coleta=coletaAtiva==='principal'?grupo:(grupo.coletas||[]).find(item=>item.id===coletaAtiva);
            if(!coleta)return null;
            const patch=(alteracao:Partial<ColetaCulturaP6>)=>update(st=>{
              const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};
              if(coletaAtiva==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...anterior,...alteracao,on:true}}};
              return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:(anterior.coletas||[]).map(item=>item.id===coletaAtiva?{...item,...alteracao,on:true}:item)}}};
            });
            return <div className="space-y-2 rounded-md border-2 border-primary/40 bg-background p-3">
              <strong className="text-sm">{tipo}</strong>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Field label="Data"><TextInput type="date" value={coleta.data||''} onChange={data=>patch({data,coletaConfirmada:Boolean(data)})}/></Field>
                <Field label="Patógeno / resultado"><AutoCompleteInput value={coleta.detalhe||''} onChange={detalhe=>patch({detalhe})} options={PATOGENOS} placeholder="Ex.: negativo ou patógeno identificado"/></Field>
                <div className="min-w-0 space-y-1"><Field label="Sensibilidade"><TextInput value={coleta.sensibilidade||''} onChange={sensibilidade=>patch({sensibilidade})} placeholder="Antibiograma"/></Field><label className="p6-cultura-pendente flex min-h-9 cursor-pointer items-center justify-end gap-2 text-sm"><input type="checkbox" checked={Boolean(coleta.pendente)} onChange={e=>patch({pendente:e.target.checked})}/>Pendente</label></div>
              </div>
              <div className="p6-acoes-registro" data-p6-acoes="linha"><button type="button" disabled={salvando} className="rounded bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{
                const id=coletaAtiva,snapshot={data:coleta.data||'',detalhe:coleta.detalhe||'',sensibilidade:coleta.sensibilidade||'',pendente:Boolean(coleta.pendente)};
                void confirmar(dados=>{const salvo=dados.culturas?.[tipo];const registro=id==='principal'?salvo:salvo?.coletas?.find(x=>x.id===id);return Boolean(registro&&registro.on&&registro.data===snapshot.data&&registro.detalhe===snapshot.detalhe&&(registro.sensibilidade||'')===snapshot.sensibilidade&&Boolean(registro.pendente)===snapshot.pendente)},'CULTURA SALVA E CONFIRMADA NO BANCO').then(ok=>{if(ok)setCulturaAberta(false)});
              }} data-p6-acao="principal">Salvar cultura</button></div>
            </div>
          })()}
        </div>
      </PainelCulturas>
      {parte!=='culturas'&&<>
      <div data-p6-lab-compacto className="order-0 rounded-lg border p-3 space-y-3" aria-label="Importar laboratório">
        <Field label="Laboratório corrido — digite apenas uma vez">
          <textarea value={textoImportacao} rows={3} readOnly={salvando} onChange={e=>{
            requisicao.current++;leitura.current?.abort();setLendo(false);setBlocosImportados([]);setAviso('');set({outrosLaboratorios:e.target.value})
          }} className="p6-field-control min-h-20 min-w-0 w-full max-w-full rounded-md border border-input bg-card px-2.5 text-base font-normal text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25" placeholder="Cole aqui um laboratório novo: Na 131, K 3,1, Hb 7,4, Leuco 15000, Cr 1,8..." />
        </Field>
        <div data-p6-frame="none" className="space-y-2 rounded border border-primary/30 bg-primary/5 p-2 text-xs">
          <LaboratorioManualRapidoP6 s={s} numero={numero} setor={setor} hoje={hoje} update={update} confirmarSalvamento={confirmarSalvamento} opcaoDetalhesImportacao={<label className="flex min-w-0 items-center gap-1.5 text-right font-semibold"><input type="checkbox" className="shrink-0" checked={detalhesResumo} onChange={e=>setDetalhesResumo(e.target.checked)}/> Incluir detalhes do hemograma/leucograma</label>} acoesImportacao={[
            <button data-p6-import type="button" disabled={!textoImportacao.trim()||salvando||lendo} className="flex min-h-14 w-full min-w-0 items-center justify-center rounded bg-primary px-2 py-2 text-center font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>void separarImportacao()} data-p6-acao="secundaria">{lendo?'LENDO EXAMES...':'SEPARAR COLETAS'}</button>,
          <button type="button" disabled={!textoImportacao.trim()||salvando||lendo} className="flex min-h-14 w-full min-w-0 items-center justify-center rounded border border-emerald-600 bg-emerald-600 px-2 py-2 text-center font-semibold text-white disabled:opacity-50" onClick={resumirLaboratorio} data-p6-acao="secundaria">RESUMIR LABORATÓRIO</button>
          ]}/>
          <span className="block text-muted-foreground">Os exames da mesma coleta ficam juntos. O horário é opcional.</span>
          <button type="button" className="rounded border px-2 py-1 font-semibold" onClick={()=>setCadastroLab({termo:'',nome:'',ocupado:false,erro:''})} data-p6-acao="secundaria">Memorizar nome de exame</button>
        </div>
        {cadastroLab&&<div className="space-y-2 rounded border p-2 text-xs" aria-label="Memorizar nome de exame">
          <p>Associe apenas o nome do laudo ao nome desejado. A associação será usada nas próximas leituras; valores e dados de pacientes não entram no dicionário.</p>
          <div className="grid gap-2 sm:grid-cols-2"><label>Nome no laudo<TextInput value={cadastroLab.termo} onChange={termo=>setCadastroLab(c=>c?{...c,termo}:c)}/></label><label>Nome no app<AutoCompleteInput value={cadastroLab.nome} onChange={nome=>setCadastroLab(c=>c?{...c,nome}:c)} options={catalogoCadastroP6('LABORATORIO')}/></label></div>
          {cadastroLab.erro&&<p role="alert">{cadastroLab.erro}</p>}
          <div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={cadastroLab.ocupado} onClick={()=>setCadastroLab(null)} data-p6-acao="cancelar">Cancelar</button><button type="button" disabled={cadastroLab.ocupado} className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={()=>void cadastrarLab()} data-p6-acao="principal">Confirmar nome</button></div>
        </div>}
        {aviso&&<p role={aviso.includes('AINDA NÃO')?'alert':'status'} className={'rounded border p-2 text-sm font-bold '+(aviso.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{aviso}</p>}
        {blocosImportados.length>0&&<div ref={revisao} className="space-y-2" aria-label="Revisão dos laboratórios importados">
          {blocosImportados.length>1&&<div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs">REVISE AS COLETAS ANTES DE SALVAR</strong><button type="button" disabled={salvando} className="rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50" onClick={()=>void salvarTodosBlocos()} data-p6-acao="principal">SALVAR TUDO ({blocosImportados.length})</button></div>}
          {coletaReunida&&<div className="flex flex-wrap items-center justify-end gap-2 text-xs">
            <span>Se os resultados forem da mesma coleta, reúna-os e confira o horário.</span>
            <button type="button" disabled={salvando} className="rounded border px-3 py-2 font-semibold" onClick={()=>{
              setBlocosImportados([paraRevisao(coletaReunida)])
              setAviso('Confira a data e os resultados antes de salvar.'+(coletaReunida.horaColeta?'':' O horário ficou em branco.'))
            }} data-p6-acao="secundaria">Reunir em uma coleta</button>
          </div>}
          {blocosImportados.map((bloco,i)=><article key={bloco.id} data-coleta-id={bloco.id} className="space-y-2 rounded border bg-muted/20 p-2">
            <div className="flex items-center justify-between gap-2"><b className="text-xs">Coleta{blocosImportados.length>1?' '+(i+1):''}</b><span className="text-[11px] text-muted-foreground">{LAB_FIELDS.filter(([key])=>bloco.values[key]).length+(bloco.values.outrosExames?.length||0)+(bloco.gasometrias||[]).reduce((n,g)=>n+Object.values(g.valores).filter(Boolean).length+Object.values(g.complementares||{}).filter(Boolean).length,0)} valores reconhecidos{bloco.pendencias?.length?' · Conferir '+[...new Set(bloco.pendencias)].join(', '):''}</span></div>
            <details open={bloco.id.startsWith('dg-')||!bloco.date||undefined}>
            <summary className="cursor-pointer py-1 text-xs font-semibold text-primary">{bloco.date?'Coleta de '+dataBR(bloco.date)+(bloco.horaColeta?' às '+bloco.horaColeta:'')+' · Editar':'Informar data da coleta'}</summary>
            <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-semibold">Data da coleta {bloco.date?'':'(não identificada)'}<TextInput aria-label={'Data da coleta importada '+(i+1)} type="date" value={bloco.date} onChange={date=>editarBloco(bloco.id,{date})}/></label>
            <label className="block text-xs font-semibold">Horário da coleta (opcional)<input aria-label={'Horário da coleta importada '+(i+1)} type="time" className="block w-full min-w-0 rounded border bg-background p-2" value={bloco.horaColeta||''} onChange={e=>editarBloco(bloco.id,{horaColeta:e.target.value})}/></label></div>
            </details>
            <ConferenciaLaboratorioP6 bloco={bloco} desabilitado={salvando||lendo} onIncluir={novo=>{
              setBlocosImportados(lista=>lista.map(b=>b.id===novo.id?paraRevisao(novo):b))
            }}/>
            <label className="block min-w-0 text-xs font-semibold [&_textarea]:whitespace-pre [&_textarea]:overflow-x-auto">Resultado do laboratório<TextArea compact value={bloco.resultado} onChange={resultado=>editarBloco(bloco.id,{resultado})} /></label>
            <div className="flex justify-end gap-2" data-p6-acoes="linha">{bloco.id.startsWith('dg-')&&<button type="button" disabled={salvando} className="rounded border px-3 py-1.5 text-xs" onClick={()=>{setBlocosImportados(v=>v.filter(x=>x.id!==bloco.id));setAviso('')}} data-p6-acao="cancelar">Cancelar</button>}<button type="button" disabled={salvando} className="rounded bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void salvarBloco(bloco)} data-p6-acao="principal">{bloco.id.startsWith('dg-')?'Salvar alterações':'CONFIRMAR E SALVAR ESTA COLETA'}</button></div>
          </article>)}
        </div>}
        <p className="text-[11px] text-muted-foreground">Confira os valores identificados antes de salvar. As setas indicam apenas aumento, redução ou estabilidade.</p>
      </div>




      <div data-p6-lab-compacto className="order-1 rounded-lg border border-primary/30 p-2 space-y-2" aria-label="Laboratórios recentes">
        <div data-p6-frame="none" className="p6-laboratorio-historico-topo flex items-center justify-between gap-2">
          <strong className="min-w-0 text-sm text-primary">Laboratórios recentes</strong>
          <div className="flex flex-wrap justify-end gap-1" data-p6-acoes="linha">
            <button type="button" className={'rounded-md border px-3 py-2 text-sm font-bold '+(mostrarHistorico?'border-red-600 bg-red-600 text-white':'border-emerald-600 bg-emerald-600 text-white')} onClick={()=>setMostrarHistorico(v=>!v)} aria-expanded={mostrarHistorico} data-p6-acao="secundaria"><Clock aria-hidden="true" className="p6-historico-icone"/>{mostrarHistorico?'Fechar histórico':'Abrir histórico'}</button>
            <button type="button" disabled={salvando||!linhas.length||!!selecao} onClick={()=>{setSelecao(iniciarSelecaoResumoLabP6(historico,selecaoVigente));setMostrarHistorico(true)}} data-p6-acao="secundaria">Selecionar</button>
          </div>
        </div>
        {selecao?<div className="space-y-1 text-xs">
          <p>Marque a linha inteira pela data ou escolha os exames individualmente. Quando houver resultados de uma data mais recente, o resumo voltará ao automático.</p>
          <div className="flex flex-wrap justify-end gap-1" data-p6-acoes="linha"><button type="button" disabled={salvando} onClick={()=>setSelecao(null)} data-p6-acao="cancelar">Cancelar</button><button type="button" disabled={salvando} onClick={()=>void confirmarSelecao(null)} data-p6-acao="secundaria">Voltar ao automático</button><button type="button" disabled={salvando} onClick={()=>void confirmarSelecao(selecao)} data-p6-acao="principal">Confirmar seleção</button></div>
        </div>:selecaoVigente&&<p className="text-xs text-muted-foreground">O resumo usa os exames selecionados manualmente. <button type="button" disabled={salvando} onClick={()=>void confirmarSelecao(null)} className="underline text-primary">Usar todos os exames da última data</button></p>}
        {mostrarHistorico&&<div data-p6-frame="none" className="max-h-64 overflow-auto p-2 text-xs">{linhas.length?<table className="w-max min-w-full border-collapse text-left text-[11px]">
          <thead><tr className="sticky top-0 bg-card">
            <th className="sticky left-0 z-10 border-b bg-card px-2 py-1">{selecao&&<input type="checkbox" className="mr-1" aria-label="Selecionar todas as linhas" checked={totaisSelecao.total>0&&totaisSelecao.marcados===totaisSelecao.total} ref={el=>{if(el)el.indeterminate=totaisSelecao.marcados>0&&totaisSelecao.marcados<totaisSelecao.total}} disabled={salvando} onChange={evento=>{const ativo=evento.target.checked;setSelecao(atual=>atual?linhas.reduce((r,{item})=>alterarSelecaoResumoLabP6(r,item,ativo),atual):atual)}}/>}Data</th>
            {colunas.map(([key,label],i)=><th key={key} className={'border-b '+classeColuna(i)}>{label}</th>)}
            {temOutros&&<th className="border-b px-2 py-1 whitespace-nowrap">Outros exames</th>}
            {temObservacoes&&<th className="border-b px-2 py-1">Observações</th>}
          </tr></thead>
          <tbody>{linhas.map(({item,origens},i)=>{
            const quando=dataBR(item.date)+(item.horaColeta?' · '+item.horaColeta:'')
            const quantidade=item.partesColeta?.length||1
            return <tr key={item.id||quando+'-'+i} className="border-b">
              <th className="sticky left-0 bg-card px-2 py-1 whitespace-nowrap"><label>{caixaSelecao(item,undefined,'linha inteira')}{quando}</label>
                <button type="button" disabled={salvando||!!selecao} className="p6-acao-excluir ml-2 rounded border border-red-500/50 px-1.5 py-0.5 text-[10px] text-red-600 disabled:opacity-50" onClick={()=>{
                  if(!window.confirm('Excluir todos os resultados da coleta de '+quando+' deste paciente? '+(quantidade>1?'A linha reúne '+quantidade+' registros. ':'')+'As outras coletas, inclusive desta data, serão preservadas.'))return
                  update(st=>({...st,labHistory:excluirLinhaLabP6(st.labHistory||[],origens)}))
                  setAviso('Exclusão solicitada. Aguarde a confirmação SALVO NO BANCO.')
                }} data-p6-acao="perigo">Excluir</button>
              </th>
              {colunas.map(([key,label],i)=><td key={key} className={classeColuna(i)}>{item.values[key]?<label>{caixaSelecao(item,'campo:'+key,label)}{item.values[key]}</label>:'—'}</td>)}
              {temOutros&&<td className="whitespace-nowrap border-l border-primary/25 pl-4 pr-2 py-1">{(item.values.outrosExames||[]).map((x,i)=><label key={chaveExtraResumoLabP6(x)+'-'+i} className="mr-2 inline-flex items-center">{caixaSelecao(item,chaveExtraResumoLabP6(x),x.nome)}{x.nome+' '+x.valor}</label>)}{!item.values.outrosExames?.length&&'—'}</td>}
              {temObservacoes&&<td className="max-w-72 px-2 py-1">{item.values.observacaoHemograma?<label>{caixaSelecao(item,'campo:observacaoHemograma','observações')}{item.values.observacaoHemograma}</label>:'—'}</td>}
            </tr>
          })}</tbody>
        </table>:'Nenhum laboratório salvo neste leito.'}</div>}
      </div>
      </>}
    </Section>
  )
}




