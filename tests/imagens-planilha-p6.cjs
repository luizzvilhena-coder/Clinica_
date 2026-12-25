const assert=require('node:assert/strict'),{test}=require('node:test')
const {mesmaImagemPlanilhaP6:mesma,imagemExcluidaPlanilhaP6:excluida,lembrarExclusaoImagemPlanilhaP6:excluir}=require('../lib/imagens-planilha-p6.ts')
const imagem=(extra={})=>({id:'mm-exame-sintetico',tipo:'TC DE CRÂNIO · sem contraste',data:'2020-12-18',hora:'10:30',laudo:'Conclusão do MobileMed',...extra})
test('reconhece o mesmo exame da planilha sem horário e com nome diferente do MobileMed',()=>{
 assert.equal(mesma(imagem(),imagem({id:'planilha-1',tipo:'Tomografia computadorizada do cranio',hora:''})),true)
 assert.equal(mesma(imagem({tipo:'RX DE TÓRAX (AP)'}),imagem({id:'planilha-2',tipo:'Radiografia de torax',hora:''})),true)
})
test('mantém exames de datas, regiões, horários, lados, contraste e projeções diferentes',()=>{
 for(const extra of [{data:'2020-12-19'},{tipo:'TC DE TÓRAX'},{hora:'15:00'},{tipo:'TC DE CRÂNIO · com contraste'}])assert.equal(mesma(imagem(),imagem({id:'outro',...extra})),false)
 assert.equal(mesma(imagem({tipo:'RX DO JOELHO (D)'}),imagem({id:'outro',tipo:'RX DE JOELHO (E)'})),false)
 assert.equal(mesma(imagem({tipo:'RX DE TÓRAX (AP)'}),imagem({id:'outro',tipo:'RX DE TÓRAX (PA)'})),false)
 assert.equal(mesma(imagem({data:''}),imagem({id:'outro',data:''})),false)
})
test('exclusão persiste sem armazenar uma segunda cópia do laudo',()=>{
 const e=imagem(),lista=excluir(undefined,e),salva=JSON.parse(JSON.stringify(lista))
 assert.equal(excluida(salva,imagem({id:'planilha-3',tipo:'TC CRANIO',hora:''})),true)
 assert.equal(salva[0].laudo,undefined)
 assert.equal(excluir(salva,e).length,1)
 assert.equal(excluida(salva,imagem({id:'novo',data:'2020-12-19'})),false)
})

// Executa a função real de importação. Os dados da prescrição e laboratório
// ficam vazios para isolar a reconciliação dos exames de imagem.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module')
const src=fs.readFileSync(path.join(__dirname,'../lib/planilha-clinica.ts'),'utf8')
const globais=src.slice(src.indexOf('export const normalPlanilha='),src.indexOf('export function lerCsvPlanilha('))
const funcao=src.slice(src.indexOf('export function complementarPacientePlanilha('),src.indexOf('\nexport type OperacaoPlanilha'))
const codigo=stripTypeScriptTypes(globais+'\n'+funcao).replace(/^export /gm,'')
const importar=vm.runInNewContext(codigo+';complementarPacientePlanilha',{createHash:require('node:crypto').createHash,structuredClone,VERSAO_MAPEAMENTO_PLANILHA:5,PLANILHA_CLINICA_URL:'fonte-de-teste',mesmaImagemPlanilhaP6:mesma,imagemExcluidaPlanilhaP6:excluida,somenteNomeAntibioticoP6:s=>{assert.ok(!s);return ''}})
const coluna=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
function fonte(extra={}){
 const c=Array(265).fill('');Object.assign(c,{150:'TC CRANIO',151:'18/12/2020',152:'Texto da planilha'},extra)
 return {nome:'PACIENTE SINTETICO',nascimento:'1970-01-01',prontuario:'',admissao:'',linha:10,leito:'UTI 1',celulas:c,hash:JSON.stringify(c),registros:c.flatMap((valor,i)=>valor?[{id:i+':'+valor,celula:coluna(i)+'10',valor,grupo:'Laudos e pareceres',rotulo:coluna(i)}]:[])}
}
const base=()=>({nomeCompleto:'PACIENTE SINTETICO',dataNascimento:'1970-01-01',examesImagem:[]})
test('a importação real mantém somente o MobileMed existente e preserva seu laudo',()=>{
 const ficha={...base(),examesImagem:[imagem()]},antes=JSON.stringify(ficha),r=importar(ficha,fonte())
 assert.equal(r.dados.examesImagem.length,1)
 assert.equal(r.dados.examesImagem[0].id,'mm-exame-sintetico')
 assert.equal(r.dados.examesImagem[0].laudo,'Conclusão do MobileMed')
 assert.equal(JSON.stringify(ficha),antes)
})
test('uma alteração em outra célula não ressuscita TC excluída antes desta atualização',()=>{
 const primeira=importar(base(),fonte()).dados
 assert.equal(primeira.examesImagem.length,1)
 const removida={...primeira,examesImagem:[]}
 const segunda=importar(removida,fonte({109:'Nova história clínica'})).dados
 assert.equal(segunda.examesImagem.length,0)
 assert.equal(segunda.hdaP6,'Nova história clínica')
 const terceira=importar(segunda,fonte({109:'Nova história clínica',152:'Laudo retificado na planilha'})).dados
 assert.equal(terceira.examesImagem.length,0)
 const novoExame=importar(terceira,fonte({151:'19/12/2020'})).dados
 assert.equal(novoExame.examesImagem.length,1)
 assert.equal(novoExame.examesImagem[0].data,'2020-12-19')
})
test('a importação real respeita a exclusão explícita e admite outra região',()=>{
 const ficha={...base(),examesImagemExcluidosP6:excluir(undefined,imagem())}
 assert.equal(importar(ficha,fonte()).dados.examesImagem.length,0)
 const r=importar(ficha,fonte({150:'TC DE TÓRAX'})).dados
 assert.equal(r.examesImagem.length,1)
 assert.equal(r.examesImagem[0].tipo,'TC DE TÓRAX')
})
