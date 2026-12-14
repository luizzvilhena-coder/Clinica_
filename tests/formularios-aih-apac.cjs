const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const ts=require('typescript'),pdfLib=require('pdf-lib')
const repo=path.resolve(__dirname,'..')
const modules={}
function carregar(file){if(modules[file])return modules[file];const m={exports:{}};const codigo=ts.transpileModule(fs.readFileSync(path.join(repo,file),'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText;new Function('module','exports',codigo)(m,m.exports);return modules[file]=m.exports}
const hospitais=carregar('lib/hospitais-documentos-p6.ts'),layouts=carregar('lib/formularios-layout-p6.ts')
function montar(props,resultado,gerar=false){
 let source=fs.readFileSync(path.join(repo,'components/uti/formularios-hospitalares-p6.tsx'),'utf8')
 if(gerar)source=source.slice(0,source.indexOf('  const grupos = campos.reduce'))+'\nreturn {gerarPdf}\n}\n'
 const m={exports:{}},estados=[]
 const react={useState:v=>[typeof v==='function'?v():v,x=>estados.push(x)],useRef:v=>({current:v}),useEffect:()=>{},useMemo:fn=>fn()}
 const jsx=(type,props)=>({type,props}),aba={location:{},close:()=>resultado.fechou=true}
 const contexto={module:m,exports:m.exports,require:n=>n==='react'?react:n==='react/jsx-runtime'?{jsx,jsxs:jsx,Fragment:'fragment'}:n==='pdf-lib'?pdfLib:n.includes('hospitais-documentos')?hospitais:layouts,fetch:async url=>({ok:true,arrayBuffer:async()=>fs.readFileSync(path.join(repo,'public',url))}),window:{open:()=>aba,setTimeout:()=>{}},URL:{createObjectURL:b=>{resultado.blob=b;return 'blob:teste'},revokeObjectURL:()=>{}},Blob,Uint8Array}
 const codigo=ts.transpileModule(source,{fileName:'editor.tsx',compilerOptions:{module:1,target:99,jsx:4}}).outputText
 new Function(...Object.keys(contexto),codigo)(...Object.values(contexto));resultado.estados=estados
 return m.exports.FormularioHospitalarP6(props)
}
function achar(node,pred){if(!node||typeof node!=='object')return; if(pred(node))return node;const kids=node.props?.children;for(const child of [kids].flat(Infinity)){const item=achar(child,pred);if(item)return item}}
function montarDocumentos(modelo,paciente,estado){
 const modulo={exports:{}},jsx=(type,props)=>({type,props});let indice=0
 const react={useState:v=>{const initial=typeof v==='function'?v():v;return [indice++===0?modelo:initial,()=>{}]},useRef:v=>({current:v}),useEffect:()=>{}}
 const contexto={module:modulo,exports:modulo.exports,require:n=>n==='react'?react:n==='react/jsx-runtime'?{jsx,jsxs:jsx,Fragment:'fragment'}:n==='next/dynamic'?{default:()=> 'editor'}:n.includes('hospitais-documentos')?hospitais:n.includes('confirmar-salvamento')?{mesmoConteudo:(a,b)=>JSON.stringify(a)===JSON.stringify(b)}:n.includes('apac-exames')?{APAC_EXAMES_SUS:[]}:{ANTIBIOTICOS:[],SEDATIVOS:[],prescricaoVisualAtual:()=>[]},console}
 const source=fs.readFileSync(path.join(repo,'components/uti/documentos-prontuario-p6.tsx'),'utf8')
 const codigo=ts.transpileModule(source,{fileName:'documentos.tsx',compilerOptions:{module:1,target:99,jsx:4}}).outputText
 new Function(...Object.keys(contexto),codigo)(...Object.values(contexto))
 return modulo.exports.DocumentosProntuarioP6({s:paciente,numero:1,hoje:'2026-11-20',hospital:'PS do Guamá',profissional:'MÉDICO TESTE',update:fn=>estado.dados=fn(estado.dados),confirmarSalvamento:async predicate=>predicate(estado.dados)})
}
async function testarRascunhos(){
 for(const modelo of ['AIH','APAC']){
  const paciente={nomeCompleto:'PACIENTE TESTE A',prontuario:'TESTE-A'},estado={dados:paciente}
  const ui=montarDocumentos(modelo,paciente,estado),editor=achar(ui,n=>n.type==='editor')
  assert.equal(editor.props.modelo,modelo);assert.equal(editor.props.dadosAutomaticos.cnes,'2694778')
  const snapshot={paciente:paciente.nomeCompleto,hospital:hospitais.HOSPITAIS_DOCUMENTOS[0].nome,cnes:'2337339',observacoes:'RASCUNHO A'}
  editor.props.onSave(snapshot);await Promise.resolve();await Promise.resolve()
  assert.deepEqual(estado.dados.documentosP6.formulariosHospitalares.rascunhos[modelo],snapshot)
  const reaberto=achar(montarDocumentos(modelo,estado.dados,estado),n=>n.type==='editor');assert.deepEqual(reaberto.props.valores,snapshot)
  // Um callback antigo não grava o rascunho A no paciente B.
  const outro={nomeCompleto:'PACIENTE TESTE B',prontuario:'TESTE-B'};estado.dados=outro
  editor.props.onSave({...snapshot,observacoes:'CALLBACK ANTIGO'});await Promise.resolve();await Promise.resolve()
  assert.deepEqual(estado.dados,outro)
 }
}

;(async()=>{
 await testarRascunhos()
 assert.equal(hospitais.hospitalDocumento('PS do Guamá').cnes,'2694778');assert.equal(hospitais.hospitalDocumento('Mário Pinotti').cnes,'2337339');assert.equal(hospitais.hospitalDocumento('Painel de UTI'),undefined)
 for(const modelo of ['AIH','APAC'])for(const hospital of hospitais.HOSPITAIS_DOCUMENTOS){
  const changes={},saved=[],resultado={}
  const valores={paciente:'PACIENTE DE TESTE',hospital:hospital.nome,cnes:hospital.cnes,executante:hospital.nome,cnesExecutante:hospital.cnes,prontuario:'TESTE-100',nascimento:'01/01/1980',sexoMasc:'sim',sexoFem:'',diagnostico:'DIAGNÓSTICO DE TESTE',cidPrincipal:'Z00',codigoProcedimento:'0301010072',procedimento:'PROCEDIMENTO DE TESTE',sintomas:'PRIMEIRA LINHA\nSEGUNDA LINHA',observacoes:'OBSERVAÇÕES DE TESTE\nCOM QUEBRA DE LINHA',medicamentos:'MEDICAMENTO DE TESTE',motivoEncaminhamento:'REAVALIAÇÃO DE TESTE'}
  const props={modelo,nomePaciente:valores.paciente,idadePaciente:'46',dataHoje:'20/11/2026',dataAdmissao:'19/11/2026',setor:'UTI',sugestoes:[],catalogo:[],dadosAutomaticos:valores,valores:{},onChange:(k,v)=>changes[k]=v,onSave:v=>saved.push(v),salvando:false,avisoSalvamento:''}
  const ui=montar(props,{})
  const select=achar(ui,n=>n.type==='select'&&n.props['aria-label']==='Hospital e CNES do documento');assert.ok(select)
  select.props.onChange({target:{value:hospital.cnes}});assert.deepEqual(changes,{hospital:hospital.nome,cnes:hospital.cnes,executante:hospital.nome,cnesExecutante:hospital.cnes})
  achar(ui,n=>n.type==='button'&&n.props.children==='💾 SALVAR RASCUNHO NO BANCO').props.onClick();assert.equal(saved[0].cnes,hospital.cnes)
  await montar(props,resultado,true).gerarPdf();assert.ok(resultado.blob,resultado.estados.join(' / '));assert.ok(!resultado.fechou)
  const bytes=new Uint8Array(await resultado.blob.arrayBuffer()),pdf=await pdfLib.PDFDocument.load(bytes),form=pdf.getForm();assert.equal(pdf.getPageCount(),modelo==='AIH'?2:1)
  for(const key of ['hospital','cnes','executante','cnesExecutante','paciente','prontuario','cidPrincipal','codigoProcedimento','procedimento'])assert.equal(form.getTextField(key).getText(),valores[key])
  assert.ok(form.getCheckBox('sexoMasc').isChecked());assert.ok(!form.getCheckBox('sexoFem').isChecked())
  const multi=form.getTextField(modelo==='AIH'?'sintomas':'observacoes');assert.ok(multi.isMultiline());assert.equal(multi.getText(),valores[modelo==='AIH'?'sintomas':'observacoes'])
  for(const campo of layouts.LAYOUTS[modelo].campos){const field=form.getField(campo.nome);assert.ok(!field.isReadOnly());assert.ok(field.acroField.getWidgets().every(w=>w.getAppearances()?.normal),'Aparência '+campo.nome)}
  multi.setText('ALTERADO APÓS REABRIR');const reaberto=await pdfLib.PDFDocument.load(await pdf.save());assert.equal(reaberto.getForm().getTextField(modelo==='AIH'?'sintomas':'observacoes').getText(),'ALTERADO APÓS REABRIR')
  if(process.env.PDF_QA_DIR){fs.mkdirSync(process.env.PDF_QA_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.PDF_QA_DIR,modelo+'-'+hospital.cnes+'.pdf'),bytes)}
 }
 console.log('AIH/APAC: seleção dos dois hospitais, CNES, salvamento do rascunho e PDFs com todos os campos editáveis e anexo da AIH preservados.')
})().catch(e=>{console.error(e);process.exitCode=1})
