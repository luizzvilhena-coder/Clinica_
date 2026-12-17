const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')(),{createLeito}=load('lib/uti')
const config=load('lib/configuracao-evolucao-p6'),culturas=load('lib/culturas-importacao'),{pendenciasVisiveisP6}=load('components/uti/pendencias-alertas-p6')
const ward=config.exclusoesPadraoEvolucaoP6('Enfermaria')
for(const id of ['PROCEDENCIA','GASOMETRIA','SEDACAO','DROGAS VASOATIVAS','HEMODIALISE','PRESCRICAO','EVACUACAO','SINAIS VITAIS/FC'])assert.ok(ward.includes(id),id)
for(const id of ['HIPOTESE DIAGNOSTICA','DIAGNOSTICO SECUNDARIO','RECONCILIACAO MEDICAMENTOSA','PARAMETROS VENTILATORIOS','DISPOSITIVOS','AVALIACAO NEUROLOGICA/GLASGOW','CULTURAS','DIETA','HIDRATACAO','LABORATORIO','EXAMES DE IMAGEM','AVALIACAO DE ESPECIALISTAS','PROBLEMAS ATIVOS','PENDENCIAS','METAS','CONDUTA'])assert.ok(!ward.includes(id),id)
assert.deepEqual(config.configuracaoEvolucaoDoLeitoP6({configuracaoEvolucaoP6:{excluidos:[]}},'Enfermaria'),[],'usuário pode marcar os tópicos além do padrão')
assert.deepEqual(config.configuracaoEvolucaoDoLeitoP6({configuracaoEvolucaoP6:{excluidos:['DIETA']}},'Enfermaria'),['DIETA'],'seleção personalizada é preservada')
const code=ts.transpileModule(fs.readFileSync('components/uti/documentos-evolucao-p6.tsx','utf8'),{compilerOptions:{module:1,jsx:4,target:99}}).outputText,m={exports:{}}
const isolados={
 '@/lib/bundle-evolucao-p6':{linhasBundleEvolucaoP6:()=>[]},
 '@/lib/problemas-ativos-p6':{problemasAtivosP6:()=>[]},
 '@/lib/nomes-dispositivos-p6':{normalizarNomeDispositivoP6:v=>v},
 '@/lib/antibioticos-alias-p6':{nomeAntibioticoCardP6:v=>v},
 '@/lib/itens-linha-unica-p6':{itensLinhaUnicaP6:v=>v.split(';').map(v=>v.trim()).filter(Boolean)},
 './evolucao-plantao':{respiratoryText:()=> 'AR AMBIENTE'},
 '@/lib/stop-infusao':{nomesStopInfusao:()=>[]},
 '@/lib/evolucao-pediatrica':{montarSecoesEvolucaoPediatrica:()=>{throw Error('fluxo pediátrico não deve ser alterado')}}
}
new Function('require','module','exports',code)(p=>isolados[p]||load(p.startsWith('@/')?p.slice(2):'components/uti/'+p),m,m.exports)
const base={...createLeito(),nomeCompleto:'PACIENTE DE TESTE',procedencia:'PROCEDÊNCIA PREENCHIDA',diag:'DIAGNÓSTICO MANTIDO',rass:'0'}
const gerar=(s,setor)=>m.exports.montarEvolucaoP6(s,'2026-12-03',setor,'EVOLUÇÃO DO DIA')
const secoes=gerar(base,'Enfermaria'),visiveis=config.filtrarSecoesEvolucaoP6(secoes,ward),sec=(lista,nome)=>lista.find(s=>s.heading===nome+':')
for(const h of ['DIAGNÓSTICO SECUNDÁRIO','RECONCILIAÇÃO MEDICAMENTOSA','ANTIMICROBIANOS PRÉVIOS','CULTURAS','EXAMES DE IMAGEM','AVALIAÇÃO','PENDÊNCIAS'])assert.deepEqual(sec(visiveis,h).lines,['- SEM'],h)
assert.deepEqual(sec(visiveis,'HIPÓTESE DIAGNÓSTICA').lines,['DIAGNÓSTICO MANTIDO'])
assert.ok(!sec(visiveis,'PROCEDÊNCIA'))
assert.ok(!sec(visiveis,'GASOMETRIA'))
assert.ok(sec(visiveis,'AVALIAÇÃO NEUROLÓGICA').lines.includes('- RASS: 0'))
const uti=gerar({...base,alergias:'',reconciliacaoMedicamentosa:''},'UTI')
assert.deepEqual(sec(uti,'ALERGIAS').lines,['- NEGA'])
assert.deepEqual(sec(uti,'RECONCILIAÇÃO MEDICAMENTOSA').lines,['- SEM'])
assert.deepEqual(sec(gerar({...base,alergias:'DIPIRONA'},'UTI'),'ALERGIAS').lines,['- DIPIRONA'],'não substitui informação preenchida')
const registro={id:'coleta-1',on:true,data:'2026-12-02',detalhe:'PATÓGENO REGISTRADO',sensibilidade:'ANTIBIOGRAMA REGISTRADO',pendente:true}
const s={...base,culturas:{Hemocultura:{on:false,data:'',detalhe:'',coletas:[registro,{...registro,id:'coleta-2',data:'2026-12-03'}]}}}
const antes=JSON.stringify(s)
const linhas=culturas.registrosCulturasCompactosP6(s).map(r=>r.linha)
assert.deepEqual(linhas,['Hemocultura 02/12/2026: PENDENTE','Hemocultura 03/12/2026: PENDENTE'])
assert.equal(pendenciasVisiveisP6(s).filter(p=>p.origem==='cultura').length,2,'uma pendência por coleta e data')
const comCultura=gerar(s,'Enfermaria')
assert.ok(sec(comCultura,'CULTURAS').lines.some(l=>l.includes('02/12/2026: PENDENTE')))
assert.ok(sec(comCultura,'PENDÊNCIAS').lines.some(l=>l.includes('03/12/2026: PENDENTE')))
assert.ok(!sec(comCultura,'CULTURAS').lines.join().includes('PATÓGENO REGISTRADO'),'modo pendente mostra somente cultura, data e pendência')
assert.equal(JSON.stringify(s),antes,'apresentação não apaga resultados ou antibiograma')
const resolvido={...s,culturas:{Hemocultura:{...s.culturas.Hemocultura,coletas:s.culturas.Hemocultura.coletas.map(c=>({...c,pendente:false}))}}}
assert.equal(pendenciasVisiveisP6(resolvido).length,0,'desmarcar retira automaticamente as pendências')
assert.ok(culturas.registrosCulturasCompactosP6(resolvido)[0].linha.includes('ANTIBIOGRAMA REGISTRADO'))
console.log('OK: padrão da enfermaria, personalização, ausências em SEM/NEGA e culturas pendentes por data na evolução, sem perder resultados.')
