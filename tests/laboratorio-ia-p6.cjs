const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {texto,resposta}=require('./fixtures/laudo-laboratorio-ia-p6.cjs')
const {validarExtracaoLaboratorioIAP6:ler}=load('lib/importacao-laboratorio-ia-p6')
const {salvarLabGasoP6:salvar,labGasoSalvoP6,lerBlocoLabGasoP6}=load('lib/laboratorio-gasometria-p6')
const {createLeito}=load('lib/uti'),{currentLab}=load('lib/lab-history')
test('extrai o resultado de cada exame; coleta não vira liberação, referência ou histórico',()=>{
 const {blocos,pendencias}=ler(resposta,texto);assert.deepEqual(pendencias,[])
 const hemo=blocos.find(b=>b.values.hb);assert.equal(hemo.date,'');assert.equal(hemo.dataLiberacao,'2026-12-12');assert.equal(hemo.horaLiberacao,'00:18')
 assert.equal(hemo.values.hb,'5,0');assert.equal(hemo.values.leuco,'5.990');assert.equal(hemo.values.plaquetas,'117.000')
 assert.equal(hemo.values.neutrofilos,'90,9% (5.450)');assert.equal(hemo.values.basofilos,'0,0% (0)');assert.equal(hemo.values.observacaoHemograma,'Anisocitose +')
 const valores=Object.assign({},...blocos.filter(b=>b.date).map(b=>b.values))
 for(const [campo,valor]of Object.entries({creat:'1,6',tfg:'63,6',calcioIonico:'1,12',ureia:'229',pcr:'66,78',potassio:'3,60',magnesio:'1,97',dhl:'740',tgo:'68',tgp:'38',tp:'11,2',tpAtividade:'113%',inr:'0,94',ttpa:'29',ttpaRatio:'1,0'}))assert.equal(valores[campo],valor,campo)
 assert.ok(blocos.filter(b=>b!==hemo).every(b=>b.date==='2026-12-11'&&b.horaColeta==='19:19'))
 const salvo=JSON.parse(JSON.stringify(salvar(createLeito(),blocos.filter(b=>b.date))))
 assert.ok(blocos.filter(b=>b.date).every(b=>labGasoSalvoP6(salvo,b)))
 assert.equal(salvo.labHistory.length,1)
 for(const b of blocos)assert.deepEqual(lerBlocoLabGasoP6(b.text,2026).values,b.values)
})
test('rejeita referências, resultados anteriores e unidades/valores sem evidência',()=>{
 const bruto=JSON.parse(JSON.stringify(resposta))
 bruto.coletas[0].exames[1].valor='12,8'
 bruto.coletas.find(b=>b.exames[0].campo==='creat').exames[0].valor='2,9'
 bruto.coletas.find(b=>b.exames[0].campo==='pcr').exames[0].unidade='µmol/L'
 const {blocos,pendencias}=ler(bruto,texto);assert.ok(pendencias.length>=3)
 assert.ok(blocos.every(b=>!b.values.hb&&!b.values.creat&&!b.values.pcr))
 assert.throws(()=>ler({coletas:[{exames:[{nome:'Creatinina',campo:'creat',valor:'0,7',evidencia:'Creatinina: 0,7'}]}]},'VALORES DE REFERÊNCIA\nCreatinina: 0,7'),/Nenhum resultado/)
})
test('duas gasometrias no mesmo dia permanecem separadas, inclusive ao editar e salvar novamente',()=>{
 const laudos=['06:00','18:00'].map(h=>`GASOMETRIA ARTERIAL\nColeta: 11/12/2026 ${h}\npH: 7,40\nPCO2: 40\nHCO3: 24`)
 const raw={coletas:laudos.map((e,i)=>({tipoGasometria:'arterial',amostra:'sangue',evidenciaColeta:`Coleta: 11/12/2026 ${i?'18:00':'06:00'}`,exames:[{nome:'pH',campo:'ph',valor:'7,40',evidencia:e},{nome:'PCO2',campo:'pco2',valor:'40',evidencia:e},{nome:'HCO3',campo:'bicarbonato',valor:'24',evidencia:e}]}))}
 const {blocos}=ler(raw,laudos.join('\n'));assert.equal(blocos.length,2);assert.ok(blocos.every(b=>b.date==='2026-12-11'))
 let s=salvar(createLeito(),blocos);assert.equal(s.gasometriasP6.length,2);assert.equal(s.gasometriaAtualP6.horaColeta,'18:00')
 const antigo={...blocos[0],horaColeta:'05:00',gasometrias:blocos[0].gasometrias.map(g=>({...g,valores:{...g.valores,ph:'7,30'}}))}
 s=salvar(s,[antigo]);assert.equal(s.gasometriasP6.length,2);assert.equal(s.gaso.ph,'7,40');assert.equal(s.gasometriasP6.find(g=>g.horaColeta==='05:00').valores.ph,'7,30')
 const b={...blocos[0],gasometrias:[],values:{hb:'6'},horaColeta:''};s=salvar(s,[b]);s=salvar(s,[{...b,id:'outra',values:{hb:'7'}}]);assert.equal(s.labHistory.length,2);assert.equal(currentLab(s).hb,'7')
})
test('outro laboratório pode colocar referência antes do resultado na tabela',()=>{
 const original='Coleta: 11/12/2026\nExame | Referência | Resultado | Unidade\nHemoglobina | 12 a 17 | 5,0 | g/dL\nPlaquetas | 150.000 a 450.000 | 117.000 | /mm³'
 const coletas=[{evidenciaColeta:'Coleta: 11/12/2026',exames:[{nome:'Hemoglobina',campo:'hb',valor:'5,0',unidade:'g/dL',evidencia:original},{nome:'Plaquetas',campo:'plaquetas',valor:'117.000',unidade:'/mm³',evidencia:original}]}]
 const {blocos}=ler({coletas},original);assert.equal(blocos[0].values.hb,'5,0');assert.equal(blocos[0].values.plaquetas,'117.000');assert.equal(blocos[0].horaColeta,'')
})
test('resultado de outro analito não pode preencher um campo apenas por aparecer no mesmo bloco',()=>{
 const hemo='Hemoglobina: 5,0 g/dL\nHematócrito: 15,0 %'
 const {blocos,pendencias}=ler({coletas:[{exames:[{nome:'Hemoglobina',campo:'hb',valor:'5,0',evidencia:hemo},{nome:'Hematócrito',campo:'ht',valor:'5,0',evidencia:hemo}]}]},hemo)
 assert.equal(blocos[0].values.hb,'5,0');assert.equal(blocos[0].values.ht,undefined);assert.ok(pendencias.some(p=>p.includes('Hematócrito')))
})
test('resumo usa controles mais recentes sem perder outros exames do mesmo dia',()=>{
 const s={...createLeito(),labHistory:[{id:'controle',date:'2026-12-11',horaColeta:'21:00',text:'',values:{hb:'6',outrosExames:[{nome:'ZINCO',valor:'90'}]}},{id:'bio',date:'2026-12-11',horaColeta:'19:00',text:'',values:{creat:'1,6',outrosExames:[{nome:'COBRE',valor:'80'}]}},{id:'anterior',date:'2026-12-11',horaColeta:'06:00',text:'',values:{hb:'5'}},{id:'outro-dia',date:'2026-12-10',text:'',values:{magnesio:'2'}}]}
 const atual=currentLab(s);assert.equal(atual.hb,'6');assert.equal(atual.creat,'1,6');assert.equal(atual.magnesio,undefined);assert.equal(atual.outrosExames.length,2)
})
