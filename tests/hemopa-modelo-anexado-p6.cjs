const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{PDFDocument}=require('pdf-lib');
const {dadosAutomaticosHemopa,camposHemopaP6,gerarHemopaPdf,avisosCamposHemopaP6,carregarMedidorHemopaP6}=load('lib/hemopa-rev3-pdf.ts'),{createLeito}=load('lib/uti.ts');
;(async()=>{
 const s={...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO MARIA APARECIDA DE ALBUQUERQUE E VASCONCELOS DA CONCEIÇÃO DE SOUZA',nomeMae:'MÃE FICTÍCIA',dataNascimento:'1980-05-12',prontuario:'FICTICIO-1',cartaoSus:'000000000000000',diag:'DIAGNÓSTICO FICTÍCIO PARA TESTE',labHistory:[{date:'2026-12-07',text:'',values:{hb:'7,5',ht:'22',plaquetas:'150000',tp:'12',ttpa:'30'}},{date:'2026-12-01',text:'',values:{hb:'8,0'}}]};
 const auto=dadosAutomaticosHemopa(s,2,'2026-12-07','PROFISSIONAL FICTÍCIO','HOSPITAL FICTÍCIO','Enfermaria');
 assert.equal(auto.hb,'7,5');assert.equal(auto.leito,'2');assert.equal(auto.setor,'Enfermaria');assert.equal(auto.hospital,'HOSPITAL FICTÍCIO');
 for(const k of ['justificativa','urgente','extrema','tacoSim','consente','medicoTermo','dataTermo','assinaturaConsentimento','tecnico'])assert.ok(!auto[k],k+' não pode ser automático');
 const manual={nome:'NOME MANUAL PRESERVADO',hospital:'',hb:'9,1',justificativa:'JUSTIFICATIVA MANUAL FICTÍCIA'};
 const merged=camposHemopaP6(s,2,'2026-12-07','TESTE','HOSPITAL','Enfermaria',manual);assert.equal(merged.nome,manual.nome);assert.equal(merged.hospital,'');assert.equal(merged.hb,'9,1');assert.equal(merged.justificativa,manual.justificativa);
 const outro=dadosAutomaticosHemopa({...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO B',prontuario:'FICTICIO-2'},8,'2026-12-07','','','UTI');assert.equal(outro.nome,'PACIENTE FICTÍCIO B');assert.equal(outro.hb,'');assert.equal(outro.leito,'8');
 const medir=await carregarMedidorHemopaP6(),base=fs.readFileSync(path.join(__dirname,'../public/modelos/hemopa-rev3-at10.pdf'));
 assert.equal(avisosCamposHemopaP6(auto,medir).length,0);
 await assert.rejects(()=>gerarHemopaPdf({...auto,nome:'NOME EXCESSIVAMENTE LONGO '.repeat(100)},base),/Nome completo.*não cabe/);
 const dados={...auto,medicoTermo:'MÉDICO MANUAL',dataTermo:'07/12/2026',medicoIncompativel:'MÉDICO MANUAL',dataIncompativel:'07/12/2026',tecnico:'TÉCNICO MANUAL',dataColeta:'07/12/2026',horaColeta:'12:34',urgente:'sim'};
 const bytes=await gerarHemopaPdf(dados,base),pdf=await PDFDocument.load(bytes),form=pdf.getForm();
 assert.equal(pdf.getPageCount(),2);assert.equal(form.getTextField('nome').getText(),s.nomeCompleto);assert.equal(form.getTextField('nascimento__0').getText(),'12');assert.equal(form.getTextField('nascimento__1').getText(),'05');assert.equal(form.getTextField('nascimento__2').getText(),'1980');assert.equal(form.getRadioGroup('tipo').getSelected(),'urgente');assert.equal(form.getRadioGroup('consentimento').getSelected(),undefined);assert.equal(form.getTextField('assinaturaConsentimento').getText(),undefined);assert.equal(form.getTextField('medicoTermo').getText(),'MÉDICO MANUAL');
 assert.equal(form.getFields().filter(f=>/^text_|^checkbox_/.test(f.getName())).length,0);let widgets=0;for(const f of form.getFields())for(const w of f.acroField.getWidgets()){assert.ok(w.getAppearances()?.normal,f.getName());widgets++}
 let anotacoes=0;for(const p of pdf.getPages())for(const ref of p.node.Annots()?.asArray()||[]){assert.ok(pdf.context.lookup(ref),'Nenhuma anotação pode ficar órfã');anotacoes++}assert.equal(anotacoes,widgets);
 if(process.env.HEMOPA_TEST_OUTPUT)fs.writeFileSync(process.env.HEMOPA_TEST_OUTPUT,bytes);
 console.log('OK: PDF editável de duas páginas, nome longo, dados do leito, prioridade manual, avisos e campos sensíveis em branco.');
})().catch(e=>{console.error(e);process.exitCode=1});
