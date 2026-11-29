const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{lerAdmissaoRapida}=load('lib/admissao-rapida.ts');
const notas=[
 ['Nefrologia','- NEFROLOGIA (23/11/26) NEFROLOGIA\nHD: HIPÓTESE REGISTRADA.\nDIURESE: 500 ML/6H\nEXAMES:\n22/11 CR 2,9\nCD: ORIENTAÇÃO DA NEFROLOGIA.\nSUGIRO:\n- MEDIDA REGISTRADA.'],
 ['Vascular','- VASCULAR (23/11/26) # CIRURGIA VASCULAR\n- ACHADO REGISTRADO\nCD:\n- ORIENTAÇÃO VASCULAR.'],
 ['Neurologia','- NEURO (22/11/26) AVALIAÇÃO REGISTRADA.\nEVOLUÇÃO: REAVALIAÇÃO NEUROLÓGICA.\nEXAME FÍSICO: ACHADO DESCRITO.\nTC DE CRÂNIO (21/11/26): ACHADO CITADO PELO ESPECIALISTA.\nCONDUTA:\n1. PRIMEIRA MEDIDA.\n2. SEGUNDA MEDIDA.'],
 ['Cirurgia Geral','- CIRUGICA (24/11/26) CIRURGIA GERAL\nAVALIAÇÃO CIRÚRGICA.\nTC DE TÓRAX (24/11/26): ACHADO NO PARECER.\nCD:\n1. ORIENTAÇÃO CIRÚRGICA.'],
];
let n=0;
for(const[especialidade,nota]of notas)for(const cd of ['CD:','C.D.:','CONDUTA:']){
 const origem=nota.replace(/CD:/g,cd)+'\n\n- USG (26/11/26) LAUDO INDEPENDENTE.\n\nP R O B L E M A S   A T I V O S: PROBLEMA ATUAL.\nC O N D U T A S: PLANO ATUAL DO PLANTÃO.\nP E N D Ê N C I A S: PENDÊNCIA ATUAL.';
 const rows=lerAdmissaoRapida(origem,2026),pareceres=rows.filter(r=>r.destino==='avaliacaoEspecialistaP6');
 assert.equal(pareceres.length,1);assert.equal(pareceres[0].especialidade,especialidade);assert.ok(pareceres[0].valor.includes(especialidade==='Neurologia'?'SEGUNDA MEDIDA.':especialidade==='Nefrologia'?'MEDIDA REGISTRADA.':especialidade==='Vascular'?'ORIENTAÇÃO VASCULAR.':'ORIENTAÇÃO CIRÚRGICA.'));
 assert.equal(rows.filter(r=>r.destino==='condutasP6').length,1);assert.equal(rows.find(r=>r.destino==='condutasP6').valor,'PLANO ATUAL DO PLANTÃO.');assert.equal(rows.filter(r=>r.destino==='exameImagemP6').length,1);assert.equal(rows.find(r=>r.destino==='exameImagemP6').valor,'LAUDO INDEPENDENTE.');
 for(const r of rows)assert.equal(r.evidencia,origem.slice(r.inicio,r.fim).trim());n++;
}
const seq=notas.map(x=>x[1]).join('\n')+'\n# CONDUTA:\nPLANO ATUAL.';
const rs=lerAdmissaoRapida(seq,2026);assert.deepEqual(rs.filter(x=>x.destino==='avaliacaoEspecialistaP6').map(x=>x.especialidade),notas.map(x=>x[0]));assert.equal(rs.find(x=>x.destino==='condutasP6').valor,'PLANO ATUAL.');n++;
const repetidas=lerAdmissaoRapida('# AVALIAÇÕES DE ESPECIALISTAS 23/11/2026\nNEFROLOGIA\nNEFROLOGIA\nHD: PRIMEIRA HIPÓTESE\nCD: PRIMEIRA ORIENTAÇÃO\nNEFROLOGIA 24/11/2026\nCD: SEGUNDA ORIENTAÇÃO\n# EVOLUÇÃO:\nEVOLUÇÃO ATUAL',2026).filter(x=>x.destino==='avaliacaoEspecialistaP6');assert.equal(repetidas.length,2);assert.deepEqual(repetidas.map(x=>x.data),['2026-11-23','2026-11-24']);assert.ok(repetidas[0].valor.includes('PRIMEIRA ORIENTAÇÃO'));assert.ok(repetidas[1].valor.includes('SEGUNDA ORIENTAÇÃO'));n++;
for(const titulo of ['CIPE','CIP','CIRURGIA PEDIÁTRICA']){
 const entrada='- '+titulo+' (29/11/26): AVALIAÇÃO REGISTRADA.\nCD: ORIENTAÇÃO PEDIÁTRICA.\n# EVOLUÇÃO:\nEVOLUÇÃO DO PLANTÃO.'
 const rows=lerAdmissaoRapida(entrada,2026),pareceres=rows.filter(r=>r.destino==='avaliacaoEspecialistaP6')
 assert.equal(pareceres.length,1);assert.equal(pareceres[0].especialidade,'Cirurgia Pediátrica');assert.equal(pareceres[0].data,'2026-11-29');assert.ok(pareceres[0].valor.includes('ORIENTAÇÃO PEDIÁTRICA.'));assert.equal(pareceres[0].valor.includes('EVOLUÇÃO DO PLANTÃO'),false);n++
}
console.log('OK: '+n+' cenários; subtítulos e CD preservados em cada parecer, datas e especialidades separadas, laudos independentes e plano atual preservados, evidência literal intacta.');
