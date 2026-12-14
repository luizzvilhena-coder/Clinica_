const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {lerPrescricaoImportada}=load('lib/leitor-prescricao-importada.ts');
const row=Array(37).fill('');Object.assign(row,{0:'PACIENTE TESTE',1:'01/01/1970',2:'56',3:'23/11/2026',5:'999999',7:'DIAGNÓSTICO TESTE',9:'NOME DA MÃE',13:'NOME DO MÉDICO',14:'DIETA ZERO',19:'CEFTRIAXONA 2G + SF 100ML EV 24/24H',26:'OMEPRAZOL 40MG EV 24/24H',34:'"INSULINA REGULAR SC CONFORME DEXTRO:\n181-220: 2 UI; 221-260: 4 UI;\n>400: 12 UI (ACIONAR PLANTONISTA)"'});
const p=lerPrescricaoImportada(row.join('\t')+'\nHDA: NOTA CLÍNICA QUE NÃO É PRESCRIÇÃO');
assert.equal(p.itens.length,4);assert.equal(p.identificacao.nomeCompleto,'PACIENTE TESTE');assert.equal(p.identificacao.prontuario,'999999');assert.equal(p.identificacao.dataNascimento,'1970-01-01');
assert.ok(p.itens.some(i=>i.texto.includes('181-220: 2 UI; 221-260: 4 UI;')&&i.texto.includes('>400: 12 UI')));
assert.ok(p.itens.every(i=>!/MÃE|MÉDICO|NOTA CLÍNICA|DIAGNÓSTICO/.test(i.texto)));
const tabela=lerPrescricaoImportada('Nome\tPosologia\tVia\nDIPIRONA 500 MG/ML\t1 Ampola(s) - 6/6h\tEndovenosa-EV\n- Diluição: 10 ML AD');
assert.equal(tabela.itens.length,1);assert.ok(tabela.itens[0].texto.includes('1 Ampola(s)'));assert.ok(tabela.itens[0].texto.includes('10 ML AD'));
assert.equal(lerPrescricaoImportada('OMEPRAZOL 40 MG EV').itens.length,1);

const admissaoCompleta=(
 'NOME: PACIENTE TESTE\nPRONTUÁRIO: 999999\n'+
 'HDA: PACIENTE RELATA USO PRÉVIO DE DIPIRONA 1G E OMEPRAZOL 40MG.\n'+
 'EXAME FÍSICO: REG, FC 95.\n'+
 'PRESCRIÇÃO:\n'+
 '1. CEFTRIAXONA 2G + SF 100ML EV 24/24H\n'+
 '2. OMEPRAZOL 40 MG EV 24/24H\n'+
 '3. INSULINA HUMANA REGULAR SC ACM\n'+
 '- OBS.: 181-220: 2 UI; 221-260: 4 UI; >400: 12 UI (ACIONAR PLANTONISTA)\n'+
 'CONDUTA: REAVALIAR EXAMES E EVOLUÇÃO.\n'
);
const nota=lerPrescricaoImportada(admissaoCompleta);
assert.equal(nota.itens.length,3,'admissão completa separa só medicamentos prescritos');
assert.equal(nota.identificacao.nomeCompleto,'PACIENTE TESTE');
assert.equal(nota.identificacao.prontuario,'999999');
assert.ok(nota.itens.some(x=>x.texto.includes('181-220: 2 UI; 221-260: 4 UI; >400: 12 UI')));
assert.ok(nota.itens.every(x=>!/HDA|CONDUTA|EXAME FÍSICO|REAVALIAR EXAMES|RELATA USO PRÉVIO/.test(x.texto)));
assert.equal(lerPrescricaoImportada('HDA: FEZ USO DE OMEPRAZOL 40MG.\nEVOLUÇÃO: SEM QUEIXAS.').itens.length,0);
assert.equal(lerPrescricaoImportada('PRESCRIÇÃO MÉDICA:\nDIPIRONA 500 MG EV 6/6H\nPENDÊNCIAS: AVALIAÇÃO MÉDICA.').itens.length,1);


const sinonimos=[
 ['TAZOCIN 4,5G EV 6/6H','Piperacilina/Tazobactam'],
 ['PIPERTAZO 4.5G EV 8/8H','Piperacilina/Tazobactam'],
 ['PIP/TAZO 4,5G EV','Piperacilina/Tazobactam'],
 ['VANCO 1G EV 12/12H','Vancomicina'],
 ['MERO 1G EV 8/8H','Meropenem'],
 ['ROCEFIN 2G EV 24/24H','Ceftriaxona'],
 ['CEF 2G EV 24/24H','Ceftriaxona'],
 ['MAXIPIME 2G EV 8/8H','Cefepime'],
]
const {reconhecerOrdemBundle}=load('lib/importacao-bundle-prescricao.ts')
for(const [linha,nome] of sinonimos){
 const resultado=lerPrescricaoImportada('PRESCRIÇÃO:\n'+linha+'\nCONDUTA: ACOMPANHAR.')
 assert.equal(resultado.itens.length,1,'alias reconhecido como item: '+linha)
 assert.equal(reconhecerOrdemBundle(resultado.itens[0].texto)?.nome,nome,'alias direcionado para ATB atual: '+linha)
}
assert.equal(reconhecerOrdemBundle('CEFEPIME 2G EV')?.nome,'Cefepime','CEF não intercepta cefepime')
assert.equal(reconhecerOrdemBundle('CEFAZOLINA 1G EV')?.nome,'Cefazolina','CEF não intercepta cefazolina')
assert.equal(reconhecerOrdemBundle('HDA: PACIENTE USAVA VANCO')?.tipo,undefined,'nome no histórico não é ordem')
assert.ok(lerPrescricaoImportada('PRESCRIÇÃO:\nCEF 2G EV').itens[0].revisar,'CEF é abreviatura ambígua: exigir revisão')


const ordensVariaveis=[
  'DIETA: ZERO + SNG ABERTA',
  'VANCO 1 G EV 12/12H',
  '500 ML DE SORO FISIOLÓGICO 0,9% DE 6 EM 6 HORAS',
  'DIPIRONA 1 G EV 6/6H',
  'TAZOCIN 4,5 G EV 8/8H'
]
for(const sequencia of [
  ordensVariaveis,
  [ordensVariaveis[4],ordensVariaveis[2],ordensVariaveis[0],ordensVariaveis[1],ordensVariaveis[3]],
  [ordensVariaveis[2],ordensVariaveis[3],ordensVariaveis[1],ordensVariaveis[4],ordensVariaveis[0]],
]){
 const corpo=sequencia.map((x,i)=>(i+1)+'. '+x).join('\n')
 const lido=lerPrescricaoImportada('NOME: PACIENTE TESTE\nHDA: HISTÓRICO CLÍNICO.\nPRESCRIÇÃO:\n'+corpo+'\nCONDUTA: REAVALIAR')
 assert.equal(lido.itens.length,5,'ordens em posições diferentes devem ser importadas')
 assert.deepEqual(lido.itens.map(x=>x.original.split('\n')[0]),sequencia.map((x,i)=>(i+1)+'. '+x))
 assert.ok(lido.itens.every(x=>!x.texto.includes('HISTÓRICO CLÍNICO')&&!x.texto.includes('REAVALIAR')))
 const atbs=lido.itens.filter(x=>reconhecerOrdemBundle(x.texto)?.tipo==='atb')
 assert.equal(atbs.length,2,'ATBs distintos não são duplicidade')
 assert.ok(atbs.every(x=>!x.duplicada))
 assert.equal(lido.itens.filter(x=>reconhecerOrdemBundle(x.texto)?.tipo==='hidratacao').length,1)
}
const {lerAdmissaoRapida}=load('lib/admissao-rapida.ts')
const admMista=lerAdmissaoRapida(
 'NOME: PACIENTE TESTE\nPRESCRIÇÃO:\n'
 +'TAZOCIN 4,5G EV 8/8H\nDIETA: ZERO\n500 ML DE SORO FISIOLÓGICO 0,9% DE 6 EM 6 HORAS\n'
 +'ATB ATUAL: VANCO 1G EV 12/12H\nCONDUTA: MANTER VIGILÂNCIA'
)
assert.equal(admMista.filter(x=>x.destino==='prescManualP6').length,4,'admissão deve aceitar dieta, ATB e hidratação em qualquer posição')
assert.ok(admMista.filter(x=>x.destino==='prescManualP6').every(x=>!x.valor.includes('MANTER VIGILÂNCIA')))
const numera=lerPrescricaoImportada('PRESCRIÇÃO:\n1. DIETA ZERO\n2. ORDEM DESCONHECIDA SEM POSOLOGIA\n3. VANCO 1G EV 12/12H')
assert.equal(numera.itens.length,2)
assert.ok(numera.naoClassificados.some(x=>x.includes('ORDEM DESCONHECIDA')),'ordem desconhecida permanece revisável sem se misturar com outra')

console.log('OK: importador de prescrição usa planilha da admissão, conserva insulina/diluição/posologia e não importa notas clínicas como medicamentos.');
