const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito');
const {reconciliarSnapshot,geracaoInvalidaEdicoesLeitoP6}=load('lib/sincronizacao-leito');
const setor='UTI privada:11111111-1111-4111-8111-111111111111:22222222-2222-4222-8222-222222222222:UTI%20CTQ';
const base={nomeCompleto:'PACIENTE SINTÉTICO',dataNascimento:'1970-01-01',prontuario:'TESTE',condutas:['ORIGINAL'],condutasAtualizadasEmP6:'2026-12-20T11:00:00Z',fc:'80'};
const local={...base,condutas:['EDIÇÃO MAIS RECENTE'],condutasAtualizadasEmP6:'2026-12-20T11:05:00Z'};
const antigo={...base,condutas:['VERSÃO ANTIGA DO OUTRO APARELHO'],condutasAtualizadasEmP6:'2026-12-20T11:02:00Z',fc:'90'};
for(const preferirRemoto of [false,true]){
 const n=mesclarAlteracoesLocais(base,local,antigo,preferirRemoto);assert.deepEqual(n.condutas,local.condutas);assert.equal(n.condutasAtualizadasEmP6,local.condutasAtualizadasEmP6);assert.equal(n.fc,'90');
 const vazia=mesclarAlteracoesLocais(base,local,{...antigo,condutas:[]},preferirRemoto);assert.deepEqual(vazia.condutas,local.condutas);
}
assert.deepEqual(reconciliarSnapshot(local,local,antigo,true,false).dados.condutas,local.condutas);
const recebido=reconciliarSnapshot(local,local,antigo,false,false);assert.deepEqual(recebido.dados.condutas,local.condutas);assert(recebido.pendente,'Corrigir no banco uma versão antiga recebida depois da confirmação');
const removida={...local,condutas:[]};assert.deepEqual(mesclarAlteracoesLocais(base,removida,antigo,true).condutas,[],'Uma exclusão nova e intencional também é preservada');
const nova={...antigo,condutas:['EDIÇÃO POSTERIOR CONFIRMADA'],condutasAtualizadasEmP6:'2026-12-20T11:06:00Z'};assert.deepEqual(mesclarAlteracoesLocais(base,local,nova,true).condutas,nova.condutas);assert.deepEqual(reconciliarSnapshot(local,local,nova,false,false).dados.condutas,nova.condutas);
const outro={...antigo,nomeCompleto:'OUTRO PACIENTE',prontuario:'OUTRO'};assert.deepEqual(reconciliarSnapshot(local,local,outro,true,false).dados,outro);assert.deepEqual(reconciliarSnapshot(null,local,outro,false,false).dados,outro);
assert.equal(geracaoInvalidaEdicoesLeitoP6(setor,1,8,base,2,8,base),false,'Alteração da geração principal não apaga rascunho da CTQ inalterada');
assert.equal(geracaoInvalidaEdicoesLeitoP6(setor,1,8,base,2,9,base),true);assert.equal(geracaoInvalidaEdicoesLeitoP6(setor,1,8,base,2,8,outro),true);assert.equal(geracaoInvalidaEdicoesLeitoP6('UTI',1,8,base,2,8,base),true);
const legado=mesclarAlteracoesLocais({condutas:['A'],fc:'80'},{condutas:['B'],fc:'80'},{condutas:['A'],fc:'90'});assert(!('condutasAtualizadasEmP6' in legado));
console.log('OK: condutas e autoria preservadas contra cópias antigas; exclusão intencional, paciente diferente e geração da CTQ protegidos.');
