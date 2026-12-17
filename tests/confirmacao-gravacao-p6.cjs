const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
function carregar(arquivo,dependencias){
 const modulo={exports:{}}
 const js=ts.transpileModule(fs.readFileSync(arquivo,'utf8'),{compilerOptions:{module:1,target:99}}).outputText
 new Function('module','exports','require',js)(modulo,modulo.exports,n=>dependencias[n]||load(n.replace(/^@\//,'').replace(/^\.\//,'lib/')))
 return modulo.exports
}
async function testar(setor,modo){
 const dados={nomeCompleto:'FICTÍCIO',prontuario:'000',fc:'80'}
 let chamadas=0
 const lido=modo==='diferente'?{...dados,fc:'90'}:{fc:'80',prontuario:'000',nomeCompleto:'FICTÍCIO'}
 const db={
  from(tabela){
   let gravando=false,colunas=''
   return {
    select(s){colunas=s;return this},eq(){return this},single(){return {data:{geracao:1}}},
    update(){gravando=true;return this},upsert(){return {error:null}},
    maybeSingle(){
     if(tabela==='p6_setor_historico')return {data:null}
     if(tabela==='uti_leitos')gravando=++chamadas===2
     if(!gravando)return {data:{versao:2,dados:{...dados,fc:'70'}}}
     assert.ok(colunas.includes('dados'))
     if(modo==='conflito'&&setor!=='UTI')return {data:null}
     return {data:{versao:modo==='outraVersao'?4:3,dados:lido}}
    },
   }
  },
  rpc:()=>({data:modo==='conflito'?{error:'conflito'}:{ok:true,versao:3}}),
 }
 const avisos=[]
 const mocks={
  'next/server':{NextResponse:Response,after:fn=>fn()},
  '@/lib/avisos-leitos-server-p6':{avisarGravacaoP6:setor=>avisos.push(setor)},
  '@/lib/contexto-profissional-server':{comAutorRota:f=>f},
  '@/lib/supabase-server':{supabaseServer:()=>db},
  '@/lib/historico-unico':{guardarHistoricoUnico:async()=>{if(modo==='erroHistorico')throw Error('falha')}},
 }
 mocks['@/lib/setor-api']=carregar('lib/setor-api.ts',mocks)
 const {PUT}=carregar('app/api/leito/route.ts',mocks)
 const r=await PUT(new Request('https://teste.invalid/api/leito?setor='+encodeURIComponent(setor),{method:'PUT',body:JSON.stringify({numero:1,versao:2,geracao:1,dados})}))
 const resultado=await r.json()
 assert.deepEqual(avisos,modo==='conflito'||setor==='Enfermaria'?[]:[setor])
 if(modo==='conflito'){assert.equal(r.status,409);assert.ok(!resultado.conteudoConfirmado);return}
 assert.equal(r.status,200,JSON.stringify(resultado))
 assert.equal(resultado.conteudoConfirmado,['igual','erroHistorico'].includes(modo))
 assert.equal(resultado.historicoSincronizado,modo!=='erroHistorico')
 assert.ok(!('dados' in resultado))
}
;(async()=>{
 for(const setor of ['UTI','Enfermaria','UTI 2'])for(const modo of ['igual','diferente','conflito'])await testar(setor,modo)
 await testar('UTI','outraVersao')
 await testar('UTI','erroHistorico')
 console.log('OK: leitura da versão gravada, conteúdo divergente, conflitos e histórico em cenários simulados.')
})().catch(e=>{console.error(e);process.exitCode=1})
