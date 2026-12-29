const {test}=require('node:test')
const ts=require('typescript'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {atualizarEvolucaoConfirmadaP6:sync}=load('lib/evolucao-confirmada-p6')
const {chaveAutorEvolucaoP6,evolucaoDoAutorP6:ler}=load('lib/evolucao-por-autor-p6')
const {gerarBaseCardsEvolucaoP6:gerar}=load('components/uti/evolucao-completa-resumo')
const {narrativaEvolucaoP6:narrativa}=load('lib/narrativa-evolucao-p6')
const data='2026-12-17',turno='Diurno'
const chave=data+':'+turno, profissional='Teste CRM PA 99999', autor=chaveAutorEvolucaoP6(profissional)
const montar=s=>gerar(s,data,'UTI',1,'Hospital fictício',true,chave)
const inicial={...createLeito(),nomeCompleto:'Paciente Fictício',prontuario:'TESTE',evolucaoRascunhoP6:'Minha avaliação.'}
const alterar=(s,ims,angulo=30,ch=chave)=>({...s,bundleUtiP6:{plantoes:{[ch]:{dados:{imsAtual:ims, cabeceiraAlvo:String(angulo),'condutaBundle:bundle-cabeceira':'Ajusto a cabeceira para o ângulo alvo'}}}}})
const antes=alterar(inicial,'2'),baseGerada=montar(antes)
const base=load('lib/texto-comparativo-p6').substituirNarrativaEvolucaoP6(baseGerada,inicial.evolucaoRascunhoP6)
const documento={texto:base,baseGerada,data,profissional,salvoEm:data+'T08:00:00Z',id:'abc'}
const antigo={...antes,evolucoesRecentesP6:{[autor]:documento},evolucoesEstruturadasP6:[{...documento,textoCompleto:base}]}

const {mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito')
const texto=s=>ler(s,profissional,data).texto
test('a primeira gravação conjunta atualiza o Bundle, preservando a narrativa e o histórico',()=>{
 const editado=base.replace('Minha avaliação.','Texto digitado.')
 const local={...antigo,evolucaoRascunhoP6:narrativa(editado),evolucoesRecentesP6:{[autor]:{...documento,texto:editado,salvoEm:data+'T10:00:00Z'}}}
 const salvo=sync(antigo,alterar(local,'5',45),autor,data,montar)
 assert.match(texto(salvo),/45°/)
 assert.match(texto(salvo),/Texto digitado\./)
 assert.equal(salvo.evolucoesEstruturadasP6[0].textoCompleto,base)
 const remoto=sync(antigo,alterar(antigo,'5',45),autor,data,montar)
 const mesclado=mesclarAlteracoesLocais(antigo,local,remoto)
 assert.match(texto(mesclado),/Texto digitado\./)
 assert.match(texto(mesclado),/45°/)
})
test('o editor recebe o Bundle com digitação pendente e protege correções manuais',()=>{
 const tela=fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8')
const rec=tela.slice(tela.indexOf(' const receberDocumento='),tela.indexOf(' useEffect(()=>{',tela.indexOf(' const receberDocumento=')))
const code=ts.transpileModule(rec+';globalThis.receber=receberDocumento',{compilerOptions:{target:99}}).outputText
const remoto=antigo,pendente=base
 const exibir={edicaoAtiva:{current:false},sincronizarBlocoBundleP6:load('lib/atualizacao-evolucao-p6').sincronizarBlocoBundleP6,...load('lib/bundle-evolucao-p6'),gerarDosCards:montar,premium:true,dataSalvar:data,setor:'UTI',chaveBundle:chave,textoAtual:{current:ler(remoto,profissional,data).texto},pendente:{current:pendente},naoConfirmados:{current:new Set()},aguardandoEspelho:{current:null},fonteInicial:{current:remoto},baseGerada:{current:base},chaveAutor:autor,profissional,evolucaoDoAutorP6:ler,plantaoAtual:()=>({data}),setRevisaoCopia(){},aplicarTexto:v=>exibir.textoAtual.current=v,setAviso(){},setHaPendentes(){}}
 vm.createContext(exibir);vm.runInContext(code,exibir)
 exibir.textoAtual.current=base.replace('Minha avaliação.','Digitando agora.')
 exibir.receber(alterar(antigo,'5',45))
 assert.equal(exibir.pendente.current,exibir.textoAtual.current)
 assert.match(exibir.pendente.current,/Digitando agora\./)
 assert.match(exibir.pendente.current,/45°/)
 exibir.textoAtual.current=exibir.pendente.current.replace('45°','35°')
 exibir.receber(alterar(antigo,'6',40))
 assert.match(exibir.pendente.current,/35°/)
 assert.match(exibir.pendente.current,/IMS ATUAL EM 6/)
 assert.doesNotMatch(exibir.pendente.current,/40°/)
})
test('a notificação privada do setor não envia o conteúdo do leito e fecha ao sair',async()=>{
 let receber,removido=false,desligado=false,enviado
 const canal={
  on(tipo,evento,fn){receber=fn;return canal},
  subscribe(){},
  httpSend(event,payload){enviado={event,payload}}
 }
 const db={channel(_,config){assert.equal(config.config.private,true);return canal},
  async removeChannel(){removido=true},realtime:{disconnect(){desligado=true}}}
 const modulo={exports:{}}
 const src=fs.readFileSync('lib/avisos-leitos-server-p6.ts','utf8')
 const js=ts.transpileModule(src,{compilerOptions:{module:1,target:99}}).outputText
 new Function('exports','require',js)(modulo.exports,()=>({supabaseServer:()=>db}))
 const {ouvirGravacoesP6,avisarGravacaoP6}=modulo.exports
 await avisarGravacaoP6('UTI')
 assert.deepEqual(enviado,{event:'alteracao',payload:{reler:true}})
 const ac=new AbortController()
 const resposta=ouvirGravacoesP6('UTI',ac.signal)
 receber({payload:{paciente:'NÃO TRANSMITIR'}})
 ac.abort()
 assert.equal(await resposta.text(),'retry: 2000\n\ndata: reler\n\n')
 assert.ok(removido&&desligado)
})
const {resumoFichaNptP6}=load('lib/resumo-ficha-npt-p6')
const {aplicarPadraoPinottiP6}=load('lib/parenteral-pinotti-p6')
const {aplicarPadraoParenteralP6}=load('lib/padroes-parenteral-p6')
const {KABIVEN_1026,fichaKabivenP6}=load('lib/kabiven-1026-p6')
const modelos=require('../lib/documentos-adicionados-p6.json')
const campos=modelos.parenteral.fields.map(f=>f.name)
for(const pin of [false,true])test('etapas, total, infusão e bolsa única em '+(pin?'Mário Pinotti':'Humberto Maradei'),()=>{
 for(const padrao of ['padrao21','padrao31','nefro','diabete']){
  const v=pin?aplicarPadraoPinottiP6({},padrao):aplicarPadraoParenteralP6({},padrao,campos)
  const r=resumoFichaNptP6({...v,gotejamento:'80'},pin)
  assert.deepEqual(r.aporte.etapas.map(e=>e.volume),pin?[1047,1052]:[1040,1050])
  assert.equal(r.aporte.total.volume,pin?2099:2090)
  assert.equal(r.aporte.dia.volume,1920)
  assert.match(r.linhas[0].texto,/1ª etapa .*2ª etapa .*Total preparado/)
 }
 const bolsa=fichaKabivenP6({padraoParenteral:KABIVEN_1026.id,gotejamento:'80'},pin)
 const r=resumoFichaNptP6(bolsa,pin)
 assert.equal(r.aporte.total.volume,1026)
 assert.equal(r.aporte.total.kcal,900)
 assert.equal(r.aporte.etapas.length,1)
 assert.match(r.linhas.map(l=>l.texto).join(' '),/Bolsa única/)
})
