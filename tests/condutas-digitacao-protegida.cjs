const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const anterior=fs.readFileSync(path.join(__dirname,'condutas-isoladas.cjs'),'utf8');
const cabeca=anterior.slice(0,anterior.indexOf('for(const repo of ['));
const ambiente=new Function('require',cabeca+'\nreturn ambiente;')(require);
const repo=path.resolve(__dirname,'..');
const setor='UTI privada:11111111-1111-4111-8111-111111111111:22222222-2222-4222-8222-222222222222:UTI%20CTQ';
const paciente={nomeCompleto:'PACIENTE SINTÉTICO',dataNascimento:'1970-01-01',prontuario:'TESTE',admissaoHospital:'2026-12-20'};
function cenario(){const a=ambiente(repo),enviados=[];const props={identidade:a.identidade.identidadeCondutas(1,setor,paciente),value:['CONDUTA ORIGINAL'],onSave:t=>enviados.push(t)};a.render(props);return {a,props,enviados,campo:()=>a.find(n=>n.type==='textarea')}}
{
 const {a,props,enviados,campo}=cenario();campo().props.onFocus?.();campo().props.onChange({target:{value:'CONDUTA DIGITADA NA CTQ\nSEGUNDA LINHA'}});assert(a.storage.get(a.identidade.chaveRascunhoCondutas(props.identidade)).includes('SEGUNDA LINHA'),'backup deve existir antes da pausa de digitação');a.render();a.tick();assert.equal(enviados.at(-1),'CONDUTA DIGITADA NA CTQ\nSEGUNDA LINHA');
 a.render({...props,value:['CONDUTA DIGITADA NA CTQ','SEGUNDA LINHA']});
 a.render({...props,value:['CONDUTA ORIGINAL','ATUALIZAÇÃO ATRASADA']});
 assert.equal(campo().props.value,'CONDUTA DIGITADA NA CTQ\nSEGUNDA LINHA','Uma atualização após o envio não pode substituir a conduta durante a edição');
 campo().props.onBlur();assert.equal(enviados.at(-1),'CONDUTA DIGITADA NA CTQ\nSEGUNDA LINHA');
 assert(a.storage.get(a.identidade.chaveRascunhoCondutas(props.identidade)).includes('CONDUTA DIGITADA NA CTQ'));
}
{
 const {a,props,campo}=cenario();campo().props.onFocus?.();a.render({...props,value:['ATUALIZADA ANTES DE DIGITAR']});assert.equal(campo().props.value,'ATUALIZADA ANTES DE DIGITAR','Focar sem editar permite atualização normal');
 campo().props.onChange({target:{value:'NOVA DIGITAÇÃO'}});a.render();campo().props.onBlur();a.render({...props,value:['RESPOSTA ANTIGA ANTES DA CONFIRMAÇÃO']});assert.equal(campo().props.value,'NOVA DIGITAÇÃO','Uma resposta atrasada não substitui texto enviado sem confirmação no estado');
 a.render({...props,value:['NOVA DIGITAÇÃO']});a.render({...props,value:['EDIÇÃO POSTERIOR COM O CAMPO FECHADO']});assert.equal(campo().props.value,'EDIÇÃO POSTERIOR COM O CAMPO FECHADO');
}
console.log('OK: CTQ leito 1 protege o texto durante edição, envio e retorno atrasado; confirma, aceita atualização fora da edição e mantém rascunho.');

{
 const a=ambiente(repo),dados={nomeCompleto:'Teste',prontuario:'01',condutas:['Inicial']}
 const identidade=a.identidade.identidadeCondutas(1,setor,dados)
 const envios=[],props={identidade,dados,value:dados.condutas,onSave:v=>envios.push(v)}
 a.render(props)
 const campo=()=>a.find(n=>n.type==='textarea')
 const status=()=>a.find(n=>n.props.role==='status')?.props.children
 const confirmar=(numero,prontuario,condutas)=>{
  a.listeners.get('uti:leito-banco-confirmado')({detail:{numero,setor,dados:{...dados,prontuario,condutas}}})
  a.render()
 }
 campo().props.onChange({target:{value:'A\nB'}});a.render();a.tick();a.render()
 assert.deepEqual(envios,['A\nB'])
 a.render({...props,value:['A','B']})
 a.render({...props,value:['antigo']})
 assert.equal(campo().props.value,'A\nB')
 confirmar(2,'01',['A','B']);confirmar(1,'02',['A','B'])
 assert.match(status(),/Aguardando/)
 confirmar(1,'01',['A']);assert.match(status(),/não confirmadas/)
 confirmar(1,'01',['A','B']);assert.match(status(),/salvas no banco/)
 assert.equal(envios.length,1)
}
