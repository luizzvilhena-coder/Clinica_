const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {createLeito,emptyAtb}=load('lib/uti.ts'),{aplicarSelecaoPendenteP6,selecaoConfirmadaP6,desfazerSelecaoPendenteP6}=load('lib/selecao-prescricao-pendente-p6.ts')
const base={...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO',prontuario:'TESTE',hb:'10'}
const rascunho={...base,tevSim:true,tevTxt:'Enoxaparina',confirmacoes:{...base.confirmacoes,tev:true},prescEditadosDetalhes:{Enoxaparina:{via:'SC',aprazamento:'24/24h',quantidade:'1',modoAdministracao:'TEXTO FICTÍCIO'}}}
const antes={...base,hb:'12'},aplicado=aplicarSelecaoPendenteP6(base,rascunho,antes)
assert.equal(base.tevSim,false,'preencher não inclui no estado compartilhado')
assert.equal(aplicado.tevSim,true);assert.equal(aplicado.hb,'12','confirmar não sobrescreve dados clínicos recebidos durante a edição')
assert.ok(selecaoConfirmadaP6(antes,aplicado,{...aplicado,hb:'13'}))
assert.equal(selecaoConfirmadaP6(antes,aplicado,base),false,'banco antigo não aceita inclusão')
const aposErro=desfazerSelecaoPendenteP6(antes,aplicado,{...aplicado,hb:'14'})
assert.equal(aposErro.tevSim,false);assert.equal(aposErro.hb,'14');assert.equal(rascunho.prescEditadosDetalhes.Enoxaparina.modoAdministracao,'TEXTO FICTÍCIO','falha não apaga rascunho')
const outro={...base,nomeCompleto:'OUTRO PACIENTE',prontuario:'OUTRO'}
assert.throws(()=>aplicarSelecaoPendenteP6(base,rascunho,outro),/paciente mudou/);assert.equal(selecaoConfirmadaP6(base,aplicado,outro),false);assert.equal(desfazerSelecaoPendenteP6(base,aplicado,outro),outro)
const atb={...base,atbSim:true,atbs:[{...emptyAtb(),nome:'Ceftriaxona',data:''}],confirmacoes:{...base.confirmacoes,atb:true}}
assert.ok(selecaoConfirmadaP6(base,atb,aplicarSelecaoPendenteP6(base,atb,base)),'sem data continua permitido pelo fluxo existente')
assert.equal(desfazerSelecaoPendenteP6(base,atb,atb).atbSim,false)
assert.throws(()=>aplicarSelecaoPendenteP6(base,atb,{...base,atbSim:true,atbs:[{...emptyAtb(),nome:'Meropenem',data:''}]}),/outra tela/,'não sobrescreve outro antibiótico confirmado durante a inclusão')
console.log('OK: seleção em rascunho, confirmação do conteúdo, reversão sem apagar texto digitado/dados concorrentes e isolamento por paciente.')
